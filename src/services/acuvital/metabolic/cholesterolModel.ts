/**
 * AcuVital One — Cholesterol Intelligence Model (Mode-Aware)
 * 
 * Uncalibrated: lipid risk classification only (Low/Moderate/High), NO value band.
 * Calibrated: value band (±5%) + LDL/HDL trends.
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
  CholesterolIntelligenceResult,
  LipidRiskLevel,
} from './metabolicTypes';

// ============================================================================
// RISK CLASSIFICATION (uncalibrated)
// ============================================================================

function classifyLipidRisk(
  features: MetabolicFeatureVector,
  hbIntelligence?: HbIntelligenceResult,
): LipidRiskLevel {
  let riskScore = 0;

  // Chronic fatigue pattern
  if (hbIntelligence) {
    if (hbIntelligence.fatigueIndex.classification === 'High') riskScore += 0.3;
    if (hbIntelligence.recoveryEfficiency.classification === 'Impaired') riskScore += 0.25;
    if (hbIntelligence.stressLoad.classification === 'High') riskScore += 0.2;
  }

  // Low HRV = metabolic stress
  if (features.hrv.rmssd < 25) riskScore += 0.2;
  if (features.hrv.stressIndex > 0.6) riskScore += 0.15;

  // Poor recovery
  if (features.recovery.recoverySlope < -0.05) riskScore += 0.15;

  if (riskScore > 0.55) return 'High';
  if (riskScore > 0.25) return 'Moderate';
  return 'Low';
}

// ============================================================================
// MAIN
// ============================================================================

export function estimateCholesterolIntelligence(
  input: EstimationInput,
  features: MetabolicFeatureVector,
  modeConfig: ModeConfig,
  hbIntelligence?: HbIntelligenceResult,
): CholesterolIntelligenceResult {
  const riskLevel = classifyLipidRisk(features, hbIntelligence);

  if (modeConfig.mode === 'uncalibrated') {
    return {
      mode: 'uncalibrated',
      riskLevel,
      // No value band — cholesterol cannot be optically inferred
      confidence: Math.min(0.55, input.sqiScore * 0.45),
    };
  }

  // ── Calibrated ──
  const coeffs = coefficientLoaderService.getMetabolicCoefficients();
  const cholAnchor =
    input.calibrationAnchors?.cholesterol ??
    input.calibrationAnchors?.cholesterol_total ??
    input.calibrationAnchors?.total_cholesterol ?? 200;

  const meanY = input.normalizedOD.Y.reduce((a, b) => a + b, 0) / input.normalizedOD.Y.length;
  const meanG = input.normalizedOD.G.reduce((a, b) => a + b, 0) / input.normalizedOD.G.length;
  const scatteringIndex = meanY / (meanG || 0.5);

  const baseChol = (coeffs.cholesterol_base || 150) + scatteringIndex * (coeffs.cholesterol_scatter_scale || 50);

  const anchorW = modeConfig.weights.anchorWeight;
  const signalW = modeConfig.weights.signalWeight;
  const blended = baseChol * signalW + cholAnchor * anchorW;
  const clamped = Math.max(100, Math.min(350, blended));

  const band = formatValueAsBand(clamped, 'cholesterol');

  return {
    mode: 'calibrated',
    riskLevel,
    ldlTrend: 'Stable',   // trend computed by metabolicTrendService
    hdlTrend: 'Stable',
    valueBand: {
      classification: riskLevel,
      value: clamped,
      valueRange: { min: band.bandMin, max: band.bandMax },
      displayRange: `${band.display} mg/dL`,
      confidence: Math.min(modeConfig.weights.confidenceCap, input.sqiScore * 0.55),
    },
    confidence: Math.min(modeConfig.weights.confidenceCap, input.sqiScore * 0.55),
  };
}
