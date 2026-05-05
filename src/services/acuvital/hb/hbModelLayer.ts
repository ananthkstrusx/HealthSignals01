/**
 * AcuVital One — Hb Model Layer
 * 
 * Three model outputs:
 * 1. Hb Proxy Estimation (secondary) — soft value + confidence → banded via valueBandFormatter
 * 2. Hb Risk Classification (primary) — Normal / Borderline / LikelyLow
 * 3. Fatigue Index Model — composite 0-100 score from HRV + recovery + perfusion
 * 
 * All outputs banded per No-Point-Estimate policy.
 * Coefficients from coefficientLoaderService (Zero Hard-Coding mandate).
 * 
 * AI Estimate – Not for Diagnostics
 */

import { coefficientLoaderService } from '@/services/acuvital/CoefficientLoaderService';
import { formatValueAsBand } from '@/utils/acuvital/valueBandFormatter';
import type { EstimationInput } from '@/services/acuvital/estimationEngines';
import type {
  HbFeatureVector,
  HbFusedFeatureVector,
  HbProxyEstimate,
  HbRiskClassification,
  HbRiskLevel,
  FatigueIndexResult,
  FatigueLevel,
} from './hbTypes';

// ============================================================================
// FEATURE WEIGHTS (default — overridden by DB coefficients)
// ============================================================================

const DEFAULT_WEIGHTS = {
  // Hb proxy regression weights
  hb_optical_rg_weight: 4.5,
  hb_optical_acdc_weight: 2.0,
  hb_perfusion_weight: 1.5,
  hb_dicrotic_weight: 0.8,
  hb_base_intercept: 12.5,
  // Fatigue index weights
  fatigue_hrv_weight: 0.35,
  fatigue_recovery_weight: 0.25,
  fatigue_perfusion_weight: 0.25,
  fatigue_respiratory_weight: 0.15,
};

// ============================================================================
// Hb PROXY ESTIMATION (Gradient-Boosting-style scoring)
// ============================================================================

export function estimateHbProxy(
  features: HbFeatureVector,
  fused: HbFusedFeatureVector,
  input: EstimationInput
): HbProxyEstimate {
  const metCoeffs = coefficientLoaderService.getMetabolicCoefficients();
  const rawCoeffs = metCoeffs as unknown as Record<string, number>;
  const w = { ...DEFAULT_WEIGHTS, ...rawCoeffs };

  // Multi-feature weighted regression
  const rGContribution = (features.optical.rGAbsorptionRatio - 0.9) * (w.hb_optical_rg_weight || DEFAULT_WEIGHTS.hb_optical_rg_weight);
  const acDcContribution = features.optical.acDcRatioR * (w.hb_optical_acdc_weight || DEFAULT_WEIGHTS.hb_optical_acdc_weight);
  const perfusionContribution = (features.perfusion.perfusionIndex / 10) * (w.hb_perfusion_weight || DEFAULT_WEIGHTS.hb_perfusion_weight);
  const dicroticContribution = features.optical.dicroticNotchDepth * (w.hb_dicrotic_weight || DEFAULT_WEIGHTS.hb_dicrotic_weight);

  let rawHb = (w.hb_base_intercept || DEFAULT_WEIGHTS.hb_base_intercept)
    + rGContribution
    + acDcContribution
    + perfusionContribution
    + dicroticContribution;

  // Gender adjustment
  const genderFactor = input.demographicGender === 'male'
    ? (metCoeffs.hemoglobin_gender_factor_male || 1.08)
    : (metCoeffs.hemoglobin_gender_factor_female || 1.0);

  // Lab anchor blending
  const hbAnchor = input.calibrationAnchors?.hemoglobin ?? input.calibrationAnchors?.hb;
  if (hbAnchor) {
    rawHb = rawHb * 0.3 + hbAnchor * 0.7;
  } else {
    rawHb *= genderFactor;
  }

  const clampedHb = Math.max(8, Math.min(18, rawHb));

  // Band via valueBandFormatter (±5%)
  const band = formatValueAsBand(clampedHb, 'hemoglobin', 'g/dL');

  // SQI-modulated confidence
  const featureConfidence = fused.normalizationMethod === 'personal' ? 0.15 : 0;
  const confidence = Math.max(0.40, Math.min(0.90,
    input.sqiScore * 0.65 + featureConfidence
  ));

  // Classification
  const classification = classifyHbLevel(clampedHb, input);

  return {
    classification,
    value: clampedHb,
    valueRange: { min: band.bandMin, max: band.bandMax },
    displayRange: `${band.display} g/dL`,
    confidence,
    unit: 'g/dL',
    calibrated: !!hbAnchor,
  };
}

// ============================================================================
// Hb RISK CLASSIFICATION
// ============================================================================

function classifyHbLevel(hb: number, input: EstimationInput): HbRiskLevel {
  const rawCoeffs = coefficientLoaderService.getMetabolicCoefficients() as unknown as Record<string, number>;

  // Demographic-adjusted boundaries
  const isMale = input.demographicGender === 'male';
  const normalMin = isMale
    ? (rawCoeffs.hb_normal_min_male || 13.0)
    : (rawCoeffs.hb_normal_min_female || 12.0);
  const borderlineMin = isMale
    ? (rawCoeffs.hb_borderline_min_male || 11.0)
    : (rawCoeffs.hb_borderline_min_female || 10.0);

  if (hb >= normalMin) return 'Normal';
  if (hb >= borderlineMin) return 'Borderline';
  return 'LikelyLow';
}

export function buildRiskClassification(
  proxy: HbProxyEstimate,
  input: EstimationInput
): HbRiskClassification {
  const rawCoeffs = coefficientLoaderService.getMetabolicCoefficients() as unknown as Record<string, number>;
  const isMale = input.demographicGender === 'male';

  return {
    level: proxy.classification,
    hbBand: proxy,
    demographicAdjusted: !!input.demographicGender,
    boundaryThresholds: {
      normalMin: isMale ? (rawCoeffs.hb_normal_min_male || 13.0) : (rawCoeffs.hb_normal_min_female || 12.0),
      borderlineMin: isMale ? (rawCoeffs.hb_borderline_min_male || 11.0) : (rawCoeffs.hb_borderline_min_female || 10.0),
      likelyLowMax: isMale ? (rawCoeffs.hb_borderline_min_male || 11.0) : (rawCoeffs.hb_borderline_min_female || 10.0),
    },
  };
}

// ============================================================================
// FATIGUE INDEX MODEL
// ============================================================================

export function computeFatigueIndex(
  features: HbFeatureVector,
  input: EstimationInput
): FatigueIndexResult {
  const rawCoeffs = coefficientLoaderService.getMetabolicCoefficients() as unknown as Record<string, number>;

  // Component contributions (each normalized 0-100)

  // HRV contribution: low RMSSD + high LF/HF = high fatigue
  const rmssdNorm = Math.max(0, Math.min(1, 1 - features.hrv.rmssd / 80));
  const lfhfNorm = Math.max(0, Math.min(1, features.hrv.lfHfRatio / 5));
  const hrvContribution = (rmssdNorm * 0.6 + lfhfNorm * 0.4) * 100;

  // Recovery contribution (currently placeholder — enriched with scan history)
  const recoveryContribution = features.recovery.overnightRecoverySlope < 0 ? 60 : 20;

  // Perfusion contribution: low perfusion = higher fatigue
  const perfNorm = Math.max(0, Math.min(1, 1 - features.perfusion.perfusionIndex / 10));
  const perfusionContribution = perfNorm * 100;

  // Respiratory contribution: low RSA = higher fatigue
  const rsaNorm = Math.max(0, Math.min(1, 1 - features.cardioRespiratory.rsaStrength));
  const respiratoryContribution = rsaNorm * 100;

  // Weighted composite
  const wHrv = rawCoeffs.fatigue_hrv_weight || DEFAULT_WEIGHTS.fatigue_hrv_weight;
  const wRec = rawCoeffs.fatigue_recovery_weight || DEFAULT_WEIGHTS.fatigue_recovery_weight;
  const wPerf = rawCoeffs.fatigue_perfusion_weight || DEFAULT_WEIGHTS.fatigue_perfusion_weight;
  const wResp = rawCoeffs.fatigue_respiratory_weight || DEFAULT_WEIGHTS.fatigue_respiratory_weight;

  const rawScore = hrvContribution * wHrv
    + recoveryContribution * wRec
    + perfusionContribution * wPerf
    + respiratoryContribution * wResp;

  const clampedScore = Math.max(0, Math.min(100, rawScore));

  // Band: ±10%
  const halfWidth = clampedScore * 0.10;
  const bandMin = Math.max(0, Math.round(clampedScore - halfWidth));
  const bandMax = Math.min(100, Math.round(clampedScore + halfWidth));

  // Classification
  let classification: FatigueLevel;
  if (clampedScore < 35) classification = 'Low';
  else if (clampedScore < 65) classification = 'Moderate';
  else classification = 'High';

  return {
    classification,
    value: clampedScore,
    valueRange: { min: bandMin, max: bandMax },
    displayRange: `${bandMin}–${bandMax}`,
    confidence: Math.max(0.45, input.sqiScore * 0.6),
    components: {
      hrvContribution: Math.round(hrvContribution),
      recoveryContribution: Math.round(recoveryContribution),
      perfusionContribution: Math.round(perfusionContribution),
      respiratoryContribution: Math.round(respiratoryContribution),
    },
  };
}
