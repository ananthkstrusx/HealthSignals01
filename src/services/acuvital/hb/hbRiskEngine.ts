/**
 * AcuVital One — Hb Risk Engine
 * 
 * Combines all intelligence inputs into a final risk assessment.
 * Three risk cases:
 *   Case 1: Fatigue ↑ + Hb proxy ↓ → High Hb risk
 *   Case 2: Fatigue ↑ + Stress ↑ (even if Hb stable) → Early risk (compensation)
 *   Case 3: Sustained downward trend (≥3 declining scans) → Chronic risk
 * 
 * AI Estimate – Not for Diagnostics
 */

import type {
  HbProxyEstimate,
  FatigueIndexResult,
  HbTrendResult,
  HbStressLoadResult,
  HbDeviationResult,
  HbRiskAssessment,
  HbRiskLevel,
} from './hbTypes';

// ============================================================================
// RISK ENGINE
// ============================================================================

export function assessHbRisk(
  proxy: HbProxyEstimate,
  fatigue: FatigueIndexResult,
  trend: HbTrendResult,
  stressLoad: HbStressLoadResult,
  deviation: HbDeviationResult
): HbRiskAssessment {
  let riskLevel: HbRiskLevel = proxy.classification;
  let riskCase: HbRiskAssessment['riskCase'] = 'none';

  // Case 1: Fatigue ↑ + Hb proxy ↓
  if (fatigue.classification !== 'Low' && proxy.classification !== 'Normal') {
    riskLevel = 'LikelyLow';
    riskCase = 'fatigue_hb_decline';
  }

  // Case 2: Fatigue ↑ + Stress ↑ (compensation phase)
  if (
    fatigue.classification !== 'Low' &&
    stressLoad.compensationPhaseDetected &&
    riskCase === 'none'
  ) {
    // Upgrade risk by one level if not already at max
    if (riskLevel === 'Normal') riskLevel = 'Borderline';
    else if (riskLevel === 'Borderline') riskLevel = 'LikelyLow';
    riskCase = 'fatigue_stress_compensation';
  }

  // Case 3: Sustained downward trend
  if (
    trend.direction === 'Declining' &&
    trend.scanCount >= 3 &&
    riskCase === 'none'
  ) {
    if (riskLevel === 'Normal') riskLevel = 'Borderline';
    riskCase = 'chronic_decline';
  }

  // Deviation override: if deviation detected below baseline, escalate
  if (deviation.deviationDetected && deviation.direction === 'below') {
    if (riskLevel === 'Normal') riskLevel = 'Borderline';
  }

  // Confidence: average of contributing confidences
  const confidence = (
    proxy.confidence +
    fatigue.confidence +
    trend.confidence +
    stressLoad.confidence
  ) / 4;

  return {
    riskLevel,
    riskTrajectory: trend.direction,
    riskCase,
    hbBand: proxy,
    confidence: parseFloat(confidence.toFixed(2)),
  };
}
