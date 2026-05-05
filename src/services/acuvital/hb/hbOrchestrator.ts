/**
 * AcuVital One — Hb Intelligence Orchestrator
 * 
 * Single entry point wiring layers 2-9.
 * Returns RiskBandEstimate (backward compatible) + HbIntelligenceResult.
 * 
 * AI Estimate – Not for Diagnostics
 */

import type { EstimationInput, RiskBandEstimate } from '@/services/acuvital/estimationEngines';
import type { HbIntelligenceResult } from './hbTypes';

import { extractHbFeatures } from './hbFeatureExtractor';
import { fuseHbFeatures } from './hbFusionLayer';
import { estimateHbProxy, buildRiskClassification, computeFatigueIndex } from './hbModelLayer';
import { updateHbTrend } from './hbTrendService';
import { updateHbBaseline, detectHbDeviation } from './hbPersonalizationService';
import { computeStressLoad, computeRecoveryEfficiency } from './hbStressCompensationService';
import { assessHbRisk } from './hbRiskEngine';
import { generateHbAlerts } from './hbAlertEngine';

const HB_PIPELINE_VERSION = 'AV1-HB-INTEL-1.0.0';

// ============================================================================
// ORCHESTRATOR
// ============================================================================

export interface HbOrchestrationResult {
  /** Backward-compatible RiskBandEstimate for existing consumers */
  riskBandEstimate: RiskBandEstimate;
  /** Full Hb intelligence output */
  intelligence: HbIntelligenceResult;
}

/**
 * Run the full Hb Intelligence Stack.
 * Called from estimateHemoglobin() in estimationEngines.ts.
 */
export function runHbIntelligence(input: EstimationInput): HbOrchestrationResult {
  // Layer 3: Feature Extraction
  const features = extractHbFeatures(input);

  // Layer 6: Personalization (update baseline first to get current state)
  // We need a preliminary estimate for baseline tracking
  const prelimFused = fuseHbFeatures(features);
  const prelimProxy = estimateHbProxy(features, prelimFused, input);
  const baseline = updateHbBaseline(prelimProxy.value);

  // Layer 4: Fusion (now with baseline context)
  const fused = fuseHbFeatures(features, baseline);

  // Layer 5: Models
  const proxy = estimateHbProxy(features, fused, input);
  const riskClassification = buildRiskClassification(proxy, input);
  const fatigueIndex = computeFatigueIndex(features, input);

  // Layer 5.3: Trend
  const trend = updateHbTrend(proxy.value);

  // Layer 6: Deviation detection
  const deviation = detectHbDeviation(proxy.value, baseline);

  // Layer 7: Stress & Compensation
  const stressLoad = computeStressLoad(features, fatigueIndex, trend);
  const recoveryEfficiency = computeRecoveryEfficiency(features, fatigueIndex);

  // Layer 8: Risk Engine
  const riskAssessment = assessHbRisk(proxy, fatigueIndex, trend, stressLoad, deviation);

  // Layer 9: Alerts
  const alerts = generateHbAlerts(proxy, fatigueIndex, trend, stressLoad, recoveryEfficiency);

  // Build backward-compatible RiskBandEstimate
  // RiskBandLevel = 'Low' | 'Moderate' | 'Elevated' | 'High' | 'Indeterminate'
  const riskBandEstimate: RiskBandEstimate = {
    riskBand: proxy.classification === 'Normal' ? 'Low'
      : proxy.classification === 'Borderline' ? 'Elevated'
      : 'High',
    valueRange: proxy.valueRange,
    displayRange: proxy.displayRange,
    confidence: proxy.confidence,
    calibrated: proxy.calibrated,
  };

  // Build full intelligence result
  const intelligence: HbIntelligenceResult = {
    riskClassification,
    fatigueIndex,
    trend,
    stressLoad,
    recoveryEfficiency,
    baseline,
    deviation,
    riskAssessment,
    alerts,
    featureVector: features,
    pipelineVersion: HB_PIPELINE_VERSION,
    timestamp: new Date().toISOString(),
  };

  console.log('🩸 Hb Intelligence:', {
    risk: riskClassification.level,
    hbBand: proxy.displayRange,
    fatigue: `${fatigueIndex.classification} (${fatigueIndex.displayRange})`,
    trend: trend.direction,
    stressLoad: stressLoad.classification,
    recovery: recoveryEfficiency.classification,
    alerts: alerts.length,
    compensation: stressLoad.compensationPhaseDetected,
  });

  return { riskBandEstimate, intelligence };
}
