/**
 * AcuVital One — HbA1c Intelligence Model (Mode-Aware)
 * 
 * Uncalibrated: risk classification only (Normal/Prediabetic/High), NO value band.
 * Calibrated: value band (±0.2 abs) + trend.
 * 
 * AI Estimate – Not for Diagnostics
 */

import type { EstimationInput } from '@/services/acuvital/estimationEngines';
import { coefficientLoaderService } from '@/services/acuvital/CoefficientLoaderService';
import { formatValueAsBand } from '@/utils/acuvital/valueBandFormatter';
import type { ModeConfig } from '../modeController';
import type { HbIntelligenceResult } from '../hb/hbTypes';
import type {
  MetabolicFeatureVector,
  HbA1cIntelligenceResult,
  HbA1cRiskLevel,
  GlucoseIntelligenceResult,
} from './metabolicTypes';

// ============================================================================
// RISK CLASSIFICATION (uncalibrated)
// ============================================================================

function classifyHbA1cRisk(
  features: MetabolicFeatureVector,
  glucoseResult: GlucoseIntelligenceResult,
  hbIntelligence?: HbIntelligenceResult,
): HbA1cRiskLevel {
  let riskScore = 0;

  // Glucose trend contributes
  if (glucoseResult.trend === 'Rising') riskScore += 0.3;
  if (glucoseResult.variability === 'High') riskScore += 0.25;
  if (glucoseResult.spikes.length > 0) riskScore += 0.15;

  // Fatigue from Hb intelligence
  if (hbIntelligence) {
    if (hbIntelligence.fatigueIndex.classification === 'High') riskScore += 0.2;
    if (hbIntelligence.fatigueIndex.classification === 'Moderate') riskScore += 0.1;
  }

  // HRV stress
  riskScore += features.hrv.stressIndex * 0.15;

  if (riskScore > 0.6) return 'High';
  if (riskScore > 0.3) return 'Prediabetic';
  return 'Normal';
}

// ============================================================================
// MAIN
// ============================================================================

export function estimateHbA1cIntelligence(
  input: EstimationInput,
  features: MetabolicFeatureVector,
  modeConfig: ModeConfig,
  glucoseResult: GlucoseIntelligenceResult,
  hbIntelligence?: HbIntelligenceResult,
): HbA1cIntelligenceResult {
  const riskLevel = classifyHbA1cRisk(features, glucoseResult, hbIntelligence);

  if (modeConfig.mode === 'uncalibrated') {
    return {
      mode: 'uncalibrated',
      riskLevel,
      // No value band in uncalibrated — 90-day average from inference is unreliable
      confidence: Math.min(0.60, input.sqiScore * 0.50),
    };
  }

  // ── Calibrated ──
  const coeffs = coefficientLoaderService.getMetabolicCoefficients();
  const hba1cAnchor = input.calibrationAnchors?.hba1c ?? input.calibrationAnchors?.hba1c_pct ?? 5.5;

  const gVariance = features.metabolicProxies.pulseAmplitudeVariability;
  const baseHbA1c = (coeffs.hba1c_base || 5.0) + gVariance * (coeffs.hba1c_variance_scale || 2.0);

  const anchorW = modeConfig.weights.anchorWeight;
  const signalW = modeConfig.weights.signalWeight;
  const blended = baseHbA1c * signalW + hba1cAnchor * anchorW;
  const clamped = Math.max(4, Math.min(14, blended));

  const band = formatValueAsBand(clamped, 'hba1c');

  return {
    mode: 'calibrated',
    riskLevel,
    valueBand: {
      classification: riskLevel,
      value: clamped,
      valueRange: { min: band.bandMin, max: band.bandMax },
      displayRange: `${band.display} %`,
      confidence: Math.min(modeConfig.weights.confidenceCap, input.sqiScore * 0.65),
    },
    confidence: Math.min(modeConfig.weights.confidenceCap, input.sqiScore * 0.65),
  };
}
