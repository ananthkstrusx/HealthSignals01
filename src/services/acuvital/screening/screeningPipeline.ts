/**
 * PSL + IADL + DACL: Screening Pipeline Orchestrator
 * 
 * Full flow: config → confidence → cohort → distribution → percentile → risk
 *          → DACL → baseline → spike → multi-signal → temporal → decision → alert
 * Writes results to screening_results and anomaly_events.
 * Supports testing_mode for lowered thresholds and extended debug logging.
 */

import { supabase } from '@/integrations/supabase/client';
import { screeningConfigLoader } from './screeningConfigLoader';
import { computeScreeningConfidence } from './confidenceEngine';
import { buildCohortKey, deriveBmiBand, deriveAgeBand } from './cohortEngine';
import { getDistribution } from './distributionEngine';
import { computePercentile } from './percentileEngine';
import { computeRisk } from './riskEngine';
import { getUserBaselines, updateBaseline } from './baselineEngine';
import { detectSpike } from './spikeDetector';
import { validateMultiSignal } from './multiSignalValidator';
import { classifyTemporalPattern } from './temporalValidator';
import { makeDecision } from './decisionEngine';
import { loadDiseasePriors, applyDACLAdjustment, type DACLConfig, type DACLResult } from './daclEngine';
import { generateAlert } from './alertEngine';
import type {
  ScreeningContext,
  ScreeningOutput,
  PSLConfig,
  PercentileResult,
  SpikeResult,
  AnomalyResult,
  AnomalySeverity,
  ConfidenceInputFactors,
  CohortDemographics,
} from './types';

/**
 * Execute the full screening pipeline.
 * Non-blocking — errors are caught and logged, never crash the scan.
 */
export async function executeScreeningPipeline(
  ctx: ScreeningContext
): Promise<ScreeningOutput | null> {
  try {
    // 1. Load config
    const config = await screeningConfigLoader.getActiveConfig();
    if (!config) {
      console.log('📊 Screening: No active config, skipping');
      return null;
    }

    const testingMode = ctx.testingMode ?? false;

    // 2. Confidence Engine
    const confidenceFactors: ConfidenceInputFactors = {
      signalQuality: ctx.signalQuality,
      motion: ctx.motion ?? 0.1,
      temporalStability: ctx.temporalStability ?? 0.7,
      sensorConsistency: ctx.sensorConsistency ?? 0.8,
      lighting: ctx.lighting ?? 0.7,
      physiologicalPlausibility: ctx.physiologicalPlausibility ?? 0.8,
    };
    const confidence = computeScreeningConfidence(confidenceFactors, config);

    if (confidence.gate === 'reject' && !testingMode) {
      console.log('📊 Screening: Confidence too low, rejecting', confidence.score);
      await storeScreeningResult(ctx, config, confidence, null, null, null, testingMode);
      return null;
    }

    // 3. Cohort Engine
    const demographics: CohortDemographics = {
      ...ctx.demographics,
      bmiBand: ctx.demographics.bmiBand ?? deriveBmiBand(undefined),
      ageBand: ctx.demographics.ageBand ?? deriveAgeBand(undefined),
    };
    const cohort = buildCohortKey(demographics);

    // 4-5. Distribution + Percentile Engines
    const allMetrics = { ...ctx.vitals, ...ctx.biomarkers };
    const percentiles: PercentileResult[] = [];

    for (const [metric, value] of Object.entries(allMetrics)) {
      if (value == null) continue;
      const dist = getDistribution(config, cohort, metric);
      if (dist) {
        percentiles.push(computePercentile(metric, value, dist));
      }
    }

    // 6. Risk Engine
    const riskResult = computeRisk(percentiles, confidence, config);

    // 7. IADL: Baseline + Spike Detection
    const baselines = await getUserBaselines(ctx.userId);
    const spikes: SpikeResult[] = [];
    const debugBaselines: Record<string, any> = {};

    for (const [metric, value] of Object.entries(allMetrics)) {
      if (value == null) continue;

      // Update baseline (always, for building history)
      if (confidence.score >= config.baselineConfig.min_confidence) {
        const updated = await updateBaseline(ctx.userId, metric, value, config);
        baselines[metric] = updated;
      }

      // Spike detection (only if we have enough history)
      const bl = baselines[metric];
      if (bl && bl.scanCount >= 3) {
        const spike = detectSpike(metric, value, bl, config, testingMode);
        spikes.push(spike);
        if (testingMode) {
          debugBaselines[metric] = { baseline: bl.baselineValue, mean: bl.meanValue, std: bl.stdValue, delta: spike.delta, z: spike.zScore };
        }
      }
    }

    // 8. Multi-Signal Validation
    const multiSignal = validateMultiSignal(spikes, config);

    // 9. Temporal Validation (use first triggered spike's metric)
    const triggeredSpikes = spikes.filter(s => s.triggered);
    let temporalType = classifyTemporalPattern(
      triggeredSpikes[0]?.metric ?? 'heartRate',
      triggeredSpikes[0]?.currentValue ?? 0,
      baselines[triggeredSpikes[0]?.metric ?? 'heartRate'] ?? { metric: '', baselineValue: 0, meanValue: 0, stdValue: 0, scanCount: 0, recentValues: [] },
      config
    );

    // 10. Anomaly confidence filter
    const anomalyConfThreshold = config.anomalyConfidenceFilter.min_confidence;
    const anomalyPassesConfidence = confidence.score >= anomalyConfThreshold;

    // Build anomaly result
    const hasTriggeredSpikes = triggeredSpikes.length > 0 && anomalyPassesConfidence;
    const severity = deriveSeverity(triggeredSpikes, multiSignal.strongCorroboration, temporalType.type);

    const anomaly: AnomalyResult = {
      flag: hasTriggeredSpikes,
      type: hasTriggeredSpikes ? temporalType.type : 'none',
      system: multiSignal.patternsMatched[0] ?? (hasTriggeredSpikes ? 'physiological' : 'none'),
      severity: hasTriggeredSpikes ? severity : 'low',
      confidence: confidence.score,
      spikes,
      multiSignal,
      temporal: temporalType,
    };

    // 10.5 DACL: Disease & Anthropometry Context Layer
    const daclConfig = (config as any).dacl_config as DACLConfig | undefined;
    let daclResult: DACLResult | undefined;

    if (daclConfig?.enabled) {
      const priors = await loadDiseasePriors(demographics.region, demographics.ethnicity);
      daclResult = applyDACLAdjustment(riskResult, priors, ctx.bmi, demographics.region, daclConfig);
    }

    // 11. Decision Engine (now with DACL context)
    const decision = makeDecision(riskResult, anomaly, daclResult);

    // Build output
    const output: ScreeningOutput = {
      mode: 'population_screening_uncalibrated',
      confidence,
      population: riskResult,
      anomaly,
      decision,
      daclResult,
      testingMode,
      debugData: testingMode ? { baselines: debugBaselines, cohortKey: cohort.key, spikeDetails: spikes, daclResult } : undefined,
    };

    // Store results
    await storeScreeningResult(ctx, config, confidence, riskResult, anomaly, decision, testingMode, output.debugData, daclResult);

    // Store anomaly events
    if (hasTriggeredSpikes) {
      await storeAnomalyEvents(ctx, triggeredSpikes, anomaly, confidence.score);
    }

    // Generate alerts (non-blocking, fire-and-forget)
    generateAlert({
      userId: ctx.userId,
      scanId: ctx.scanId,
      decision,
      daclResult,
      confidence: confidence.score,
      anomalyFlag: anomaly.flag,
      populationRisk: riskResult.level,
    }).catch(e => console.warn('⚠️ Alert generation failed:', e));

    console.log('✅ Screening pipeline complete:', {
      confidence: confidence.score.toFixed(2),
      gate: confidence.gate,
      risk: riskResult.level,
      daclAdjustedRisk: daclResult?.adjustedRiskLevel,
      anomalyFlag: anomaly.flag,
      priority: decision.priority,
    });

    return output;

  } catch (error) {
    console.error('⚠️ Screening pipeline error (non-blocking):', error);
    return null;
  }
}

// ─── Helpers ───

function deriveSeverity(
  spikes: SpikeResult[],
  strongCorroboration: boolean,
  temporalType: string
): AnomalySeverity {
  const maxDelta = Math.max(...spikes.map(s => Math.abs(s.delta)));
  const maxZ = Math.max(...spikes.map(s => Math.abs(s.zScore)));

  if ((maxDelta > 0.3 || maxZ > 3) && strongCorroboration) return 'critical';
  if (maxDelta > 0.2 || maxZ > 2.5 || (strongCorroboration && temporalType === 'sustained')) return 'high';
  if (strongCorroboration || temporalType === 'sustained' || maxDelta > 0.15) return 'moderate';
  return 'low';
}

async function storeScreeningResult(
  ctx: ScreeningContext,
  config: PSLConfig,
  confidence: any,
  risk: any,
  anomaly: any,
  decision: any,
  testingMode: boolean,
  debugData?: Record<string, any>,
  daclResult?: DACLResult
) {
  try {
    await supabase.from('screening_results').insert({
      user_id: ctx.userId,
      scan_id: ctx.scanId,
      confidence: confidence.score,
      confidence_gate: confidence.gate,
      population_risk: risk?.level ?? 'unknown',
      percentiles: risk?.percentiles ?? {},
      anomaly_flag: anomaly?.flag ?? false,
      anomaly_details: anomaly ? { type: anomaly.type, system: anomaly.system, severity: anomaly.severity, patterns: anomaly.multiSignal.patternsMatched } : {},
      final_priority: decision?.priority ?? 'normal',
      final_reason: decision?.reason ?? null,
      action_recommendation: decision?.actionRecommendation ?? null,
      testing_mode: testingMode,
      debug_data: testingMode ? (debugData ?? {}) : {},
      dacl_context: daclResult ? {
        baseRisk: daclResult.baseRiskLevel,
        adjustedRisk: daclResult.adjustedRiskLevel,
        bmiContext: daclResult.bmiContext,
        priorsApplied: daclResult.priorsApplied.map(p => p.condition),
        amplificationCapped: daclResult.amplificationCapped,
      } : {},
    });
  } catch (e) {
    console.warn('⚠️ Failed to store screening result:', e);
  }
}

async function storeAnomalyEvents(
  ctx: ScreeningContext,
  spikes: SpikeResult[],
  anomaly: AnomalyResult,
  confidence: number
) {
  try {
    const events = spikes.map(s => ({
      user_id: ctx.userId,
      scan_id: ctx.scanId,
      metric: s.metric,
      current_value: s.currentValue,
      baseline_value: s.baselineValue,
      delta: s.delta,
      z_score: s.zScore,
      spike_score: s.spikeScore,
      severity: anomaly.severity,
      anomaly_type: anomaly.type,
      confidence,
      multi_signal_corroboration: {
        patterns: anomaly.multiSignal.patternsMatched,
        strong: anomaly.multiSignal.strongCorroboration,
      },
    }));
    
    await supabase.from('anomaly_events').insert(events);
  } catch (e) {
    console.warn('⚠️ Failed to store anomaly events:', e);
  }
}
