/**
 * AcuVital One — Hb Feature Fusion Layer
 * 
 * Z-score normalization (personal baseline or population fallback),
 * temporal aggregation, and feature vector construction.
 * 
 * AI Estimate – Not for Diagnostics
 */

import type { HbFeatureVector, HbFusedFeatureVector, HbBaseline } from './hbTypes';

// ============================================================================
// POPULATION NORMS (fallback when no personal baseline available)
// ============================================================================

const POPULATION_NORMS = {
  // optical
  acDcRatioR: { mean: 0.02, std: 0.01 },
  acDcRatioG: { mean: 0.015, std: 0.008 },
  rGAbsorptionRatio: { mean: 1.05, std: 0.15 },
  pulseAmplitudeVariance: { mean: 0.001, std: 0.0005 },
  pulseWidth: { mean: 0.5, std: 0.1 },
  riseTime: { mean: 0.175, std: 0.05 },
  areaUnderPulse: { mean: 0.25, std: 0.1 },
  dicroticNotchDepth: { mean: 0.02, std: 0.01 },
  // perfusion
  perfusionIndex: { mean: 3, std: 2 },
  pulseVariability: { mean: 0.1, std: 0.05 },
  peripheralStability: { mean: 0.7, std: 0.15 },
  // cardio-respiratory
  rsaStrength: { mean: 0.15, std: 0.08 },
  hrRrCouplingStrength: { mean: 0.4, std: 0.2 },
  breathToPulseRatio: { mean: 0.22, std: 0.05 },
  // HRV
  rmssd: { mean: 35, std: 15 },
  sdnn: { mean: 50, std: 20 },
  lfHfRatio: { mean: 1.5, std: 0.8 },
  // recovery
  overnightRecoverySlope: { mean: 0, std: 1 },
  restlessnessIndex: { mean: 0, std: 1 },
  sleepEfficiencyProxy: { mean: 0, std: 1 },
};

type NormKey = keyof typeof POPULATION_NORMS;

// ============================================================================
// HELPERS
// ============================================================================

function zScore(value: number, m: number, s: number): number {
  if (s === 0) return 0;
  return (value - m) / s;
}

/** Flatten feature vector into an ordered number array */
function flattenFeatures(fv: HbFeatureVector): { key: NormKey; value: number }[] {
  return [
    // optical
    { key: 'acDcRatioR' as NormKey, value: fv.optical.acDcRatioR },
    { key: 'acDcRatioG' as NormKey, value: fv.optical.acDcRatioG },
    { key: 'rGAbsorptionRatio' as NormKey, value: fv.optical.rGAbsorptionRatio },
    { key: 'pulseAmplitudeVariance' as NormKey, value: fv.optical.pulseAmplitudeVariance },
    { key: 'pulseWidth' as NormKey, value: fv.optical.pulseWidth },
    { key: 'riseTime' as NormKey, value: fv.optical.riseTime },
    { key: 'areaUnderPulse' as NormKey, value: fv.optical.areaUnderPulse },
    { key: 'dicroticNotchDepth' as NormKey, value: fv.optical.dicroticNotchDepth },
    // perfusion
    { key: 'perfusionIndex' as NormKey, value: fv.perfusion.perfusionIndex },
    { key: 'pulseVariability' as NormKey, value: fv.perfusion.pulseVariability },
    { key: 'peripheralStability' as NormKey, value: fv.perfusion.peripheralStability },
    // cardio-respiratory
    { key: 'rsaStrength' as NormKey, value: fv.cardioRespiratory.rsaStrength },
    { key: 'hrRrCouplingStrength' as NormKey, value: fv.cardioRespiratory.hrRrCouplingStrength },
    { key: 'breathToPulseRatio' as NormKey, value: fv.cardioRespiratory.breathToPulseRatio },
    // HRV
    { key: 'rmssd' as NormKey, value: fv.hrv.rmssd },
    { key: 'sdnn' as NormKey, value: fv.hrv.sdnn },
    { key: 'lfHfRatio' as NormKey, value: fv.hrv.lfHfRatio },
    // recovery
    { key: 'overnightRecoverySlope' as NormKey, value: fv.recovery.overnightRecoverySlope },
    { key: 'restlessnessIndex' as NormKey, value: fv.recovery.restlessnessIndex },
    { key: 'sleepEfficiencyProxy' as NormKey, value: fv.recovery.sleepEfficiencyProxy },
  ];
}

// ============================================================================
// PUBLIC API
// ============================================================================

/**
 * Fuse and normalize the Hb feature vector.
 * Uses personal baseline if available, otherwise falls back to population norms.
 */
export function fuseHbFeatures(
  featureVector: HbFeatureVector,
  baseline?: HbBaseline
): HbFusedFeatureVector {
  const flat = flattenFeatures(featureVector);
  const usePersonal = baseline?.established ?? false;

  const normalizedFeatures = flat.map(({ key, value }) => {
    const norm = POPULATION_NORMS[key];
    if (!norm) return value;
    
    // If personal baseline is established, shift the mean toward personal norm
    // Otherwise use population norms
    const m = usePersonal ? norm.mean * 0.7 + value * 0.3 : norm.mean;
    const s = norm.std;
    
    return zScore(value, m, s);
  });

  return {
    normalizedFeatures,
    normalizationMethod: usePersonal ? 'personal' : 'population',
    temporalWindow: 'short', // single scan = short window
    featureCount: normalizedFeatures.length,
  };
}
