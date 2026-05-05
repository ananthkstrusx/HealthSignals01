/**
 * AcuVital One — Metabolic Intelligence Orchestrator
 * 
 * Single entry point for Glucose, HbA1c, Cholesterol intelligence.
 * Returns three RiskBandEstimate (backward compatible) + MetabolicIntelligenceResult.
 * 
 * AI Estimate – Not for Diagnostics
 */

import type { EstimationInput, RiskBandEstimate } from '@/services/acuvital/estimationEngines';
import type { HbIntelligenceResult } from '../hb/hbTypes';
import type { MetabolicIntelligenceResult } from './metabolicTypes';
import { resolveMode } from '../modeController';
import { extractMetabolicFeatures } from './metabolicFeatureExtractor';
import { estimateGlucoseIntelligence } from './glucoseModel';
import { estimateHbA1cIntelligence } from './hba1cModel';
import { estimateCholesterolIntelligence } from './cholesterolModel';
import { updateMetabolicTrend } from './metabolicTrendService';
import { detectMetabolicCompensation } from './metabolicCompensationDetector';
import { generateMetabolicAlerts } from './metabolicAlertEngine';

const METABOLIC_PIPELINE_VERSION = 'AV1-METAB-INTEL-1.0.0';

export interface MetabolicOrchestrationResult {
  glucoseEstimate: RiskBandEstimate;
  hba1cEstimate: RiskBandEstimate;
  cholesterolEstimate: RiskBandEstimate;
  intelligence: MetabolicIntelligenceResult;
}

/**
 * Run the full Metabolic Intelligence Stack.
 */
export function runMetabolicIntelligence(
  input: EstimationInput,
  hbIntelligence?: HbIntelligenceResult,
): MetabolicOrchestrationResult {
  // ── Resolve modes per parameter ──
  const glucoseMode = resolveMode({
    hasAnchor: !!(input.calibrationAnchors?.glucose ?? input.calibrationAnchors?.blood_glucose),
    anchorTimestamp: null,
    demographicAge: input.demographicAge,
  });
  const hba1cMode = resolveMode({
    hasAnchor: !!(input.calibrationAnchors?.hba1c ?? input.calibrationAnchors?.hba1c_pct),
    anchorTimestamp: null,
    demographicAge: input.demographicAge,
  });
  const cholMode = resolveMode({
    hasAnchor: !!(input.calibrationAnchors?.cholesterol ?? input.calibrationAnchors?.cholesterol_total ?? input.calibrationAnchors?.total_cholesterol),
    anchorTimestamp: null,
    demographicAge: input.demographicAge,
  });

  // ── Feature extraction ──
  const features = extractMetabolicFeatures(input);

  // ── Per-parameter models ──
  const glucoseResult = estimateGlucoseIntelligence(input, features, glucoseMode);
  const hba1cResult = estimateHbA1cIntelligence(input, features, hba1cMode, glucoseResult, hbIntelligence);
  const cholResult = estimateCholesterolIntelligence(input, features, cholMode, hbIntelligence);

  // ── Trends ──
  const glucoseTrendValue = glucoseResult.valueBand?.value ?? 100;
  const hba1cTrendValue = hba1cResult.valueBand?.value ?? 5.5;
  const cholTrendValue = cholResult.valueBand?.value ?? 200;

  const glucoseTrend = updateMetabolicTrend('glucose', glucoseTrendValue);
  const hba1cTrend = updateMetabolicTrend('hba1c', hba1cTrendValue);
  const cholTrend = updateMetabolicTrend('cholesterol', cholTrendValue);

  // ── Compensation detection ──
  const compensation = detectMetabolicCompensation(features, glucoseResult, hbIntelligence);

  // ── Alerts ──
  const trends = { glucose: glucoseTrend, hba1c: hba1cTrend, cholesterol: cholTrend };
  const alerts = generateMetabolicAlerts(glucoseResult, hba1cResult, cholResult, compensation, trends);

  // ── Build backward-compatible RiskBandEstimates ──
  const glucoseEstimate: RiskBandEstimate = glucoseResult.valueBand
    ? {
        riskBand: glucoseResult.trend === 'Stable' ? 'Low' : glucoseResult.trend === 'Rising' ? 'Elevated' : 'Moderate',
        valueRange: glucoseResult.valueBand.valueRange,
        displayRange: glucoseResult.valueBand.displayRange,
        confidence: glucoseResult.confidence,
        calibrated: glucoseResult.mode === 'calibrated',
      }
    : {
        riskBand: glucoseResult.trend === 'Stable' ? 'Low' : glucoseResult.trend === 'Rising' ? 'Elevated' : 'Moderate',
        valueRange: { min: 0, max: 0 },
        displayRange: `Trend: ${glucoseResult.trend}`,
        confidence: glucoseResult.confidence,
        calibrated: false,
      };

  const hba1cEstimate: RiskBandEstimate = hba1cResult.valueBand
    ? {
        riskBand: hba1cResult.riskLevel === 'Normal' ? 'Low' : hba1cResult.riskLevel === 'Prediabetic' ? 'Elevated' : 'High',
        valueRange: hba1cResult.valueBand.valueRange,
        displayRange: hba1cResult.valueBand.displayRange,
        confidence: hba1cResult.confidence,
        calibrated: hba1cResult.mode === 'calibrated',
      }
    : {
        riskBand: hba1cResult.riskLevel === 'Normal' ? 'Low' : hba1cResult.riskLevel === 'Prediabetic' ? 'Elevated' : 'High',
        valueRange: { min: 0, max: 0 },
        displayRange: `Risk: ${hba1cResult.riskLevel}`,
        confidence: hba1cResult.confidence,
        calibrated: false,
      };

  const cholesterolEstimate: RiskBandEstimate = cholResult.valueBand
    ? {
        riskBand: cholResult.riskLevel === 'Low' ? 'Low' : cholResult.riskLevel === 'Moderate' ? 'Moderate' : 'High',
        valueRange: cholResult.valueBand.valueRange,
        displayRange: cholResult.valueBand.displayRange,
        confidence: cholResult.confidence,
        calibrated: cholResult.mode === 'calibrated',
      }
    : {
        riskBand: cholResult.riskLevel === 'Low' ? 'Low' : cholResult.riskLevel === 'Moderate' ? 'Moderate' : 'High',
        valueRange: { min: 0, max: 0 },
        displayRange: `Risk: ${cholResult.riskLevel}`,
        confidence: cholResult.confidence,
        calibrated: false,
      };

  const intelligence: MetabolicIntelligenceResult = {
    glucose: glucoseResult,
    hba1c: hba1cResult,
    cholesterol: cholResult,
    trends,
    compensation,
    alerts,
    featureVector: features,
    pipelineVersion: METABOLIC_PIPELINE_VERSION,
    timestamp: new Date().toISOString(),
  };

  console.log('🧬 Metabolic Intelligence:', {
    glucose: `${glucoseResult.mode} → ${glucoseResult.trend}`,
    hba1c: `${hba1cResult.mode} → ${hba1cResult.riskLevel}`,
    cholesterol: `${cholResult.mode} → ${cholResult.riskLevel}`,
    compensation: compensation.compensationDetected,
    alerts: alerts.length,
  });

  return { glucoseEstimate, hba1cEstimate, cholesterolEstimate, intelligence };
}
