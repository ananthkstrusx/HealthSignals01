/**
 * CAAE: Calibrated Coefficient Engine
 * 
 * Implements passive coefficient application for calibrated mode.
 * Coefficients are "nudges" not "drivers" — dampened, clamped, and gated.
 * 
 * Key formulae:
 *   k_eff = 1 + C_system × (k − 1)           [passive mode]
 *   δ_k = clamp(k_eff − 1, −max, +max)        [system dampening]
 *   k_t+1 = k_t + β_cal × (k_uncal − k_t)    [frozen learning]
 */

import type {
  CalibratedCoefficientConfig,
  CGLAdjustedMetric,
  CGLConfig,
  CGLContext,
  CGLMetadata,
  CGLOverlayResult,
} from './types';
import type { MetricAdjustmentDeltas } from './coefficientReader';
import { cglConfigLoader } from './cglConfigLoader';

/** System category mapping for dampening lookup */
const METRIC_TO_SYSTEM: Record<string, string> = {
  heartRate: 'vitals',
  systolicBp: 'vitals',
  diastolicBp: 'vitals',
  spo2: 'vitals',
  hrv: 'vitals',
  respiratoryRate: 'respiratory',
  temperature: 'vitals',
  hemoglobin: 'metabolic',
  glucose: 'metabolic',
  bloodGlucose: 'metabolic',
  hba1c: 'metabolic',
  cholesterol: 'metabolic',
  totalCholesterol: 'metabolic',
  ldlCholesterol: 'metabolic',
  hdlCholesterol: 'metabolic',
  triglycerides: 'metabolic',
  creatinine: 'renal',
  bun: 'renal',
  albumin: 'renal',
  bilirubin: 'metabolic',
  // Neuro/autonomic
  autonomicBalance: 'neuro',
  stressIndex: 'neuro',
  // Circadian
  circadianPhase: 'circadian',
  sleepReadiness: 'circadian',
};

/**
 * Get the system dampening cap for a given metric.
 */
export function getSystemDampening(
  metricName: string,
  config: CalibratedCoefficientConfig
): number {
  const system = METRIC_TO_SYSTEM[metricName] ?? 'vitals';
  return config.systemDampening[system] ?? 0.02; // default to most conservative
}

/**
 * Apply calibrated (passive) coefficient to a single raw value.
 * 
 * Formula: k_eff = 1 + C_system × (k − 1), then clamp.
 * Confidence gate: C < threshold → return raw.
 * Output deviation guard: |adjusted − deviceTruth| > ε → override.
 */
export function applyCalibratedCoefficient(
  rawValue: number,
  coefficientK: number,
  systemConfidence: number,
  metricName: string,
  config: CalibratedCoefficientConfig,
  deviceTruth?: number
): { adjusted: number; deltaApplied: number; gated: boolean } {
  // Confidence gate
  if (systemConfidence < config.confidenceGate) {
    return { adjusted: rawValue, deltaApplied: 0, gated: true };
  }

  // Passive mode: k_eff = 1 + C_system × (k − 1)
  const kPassive = 1 + systemConfidence * (coefficientK - 1);

  // Hard clamp k within bounds
  const kClamped = Math.max(config.coefficientClamp.min, Math.min(config.coefficientClamp.max, kPassive));

  // System-specific dampening
  const maxInfluence = getSystemDampening(metricName, config);
  const deltaK = Math.max(-maxInfluence, Math.min(maxInfluence, kClamped - 1));

  // Apply: adjusted = raw × (1 + δ_k)
  let adjusted = rawValue * (1 + deltaK);

  // Output deviation guard: if device truth is available
  if (deviceTruth !== undefined) {
    const deviation = Math.abs(adjusted - deviceTruth) / Math.abs(deviceTruth || 1);
    if (deviation > config.outputDeviationEpsilon) {
      adjusted = deviceTruth;
      return { adjusted, deltaApplied: 0, gated: false };
    }
  }

  return { adjusted, deltaApplied: deltaK, gated: false };
}

/**
 * Frozen + anchored learning for calibrated mode.
 * k_t+1 = k_t + β_cal × (k_uncal − k_t)
 * Very slow alignment to uncalibrated insights.
 */
export function applyFrozenLearning(
  currentK: number,
  uncalibratedK: number,
  config: CalibratedCoefficientConfig
): number {
  return currentK + config.learningRateCal * (uncalibratedK - currentK);
}

/**
 * Synthetic anchor regularization penalty.
 * Returns the regularization term: λ_cal × (k − k_synthetic)²
 */
export function computeSyntheticAnchorPenalty(
  k: number,
  kSynthetic: number,
  lambdaCal: number
): number {
  return lambdaCal * Math.pow(k - kSynthetic, 2);
}

/**
 * Full calibrated-mode overlay for vitals and biomarkers.
 * Mirror of applyCGLOverlay but with passive coefficient application.
 */
export function applyCGLOverlayCalibratedMode(
  rawVitals: Record<string, number | null>,
  rawBiomarkers: Record<string, number | null>,
  cglConfig: CGLConfig,
  calConfig: CalibratedCoefficientConfig,
  coeffDeltas: MetricAdjustmentDeltas | null,
  context: CGLContext,
  deviceTruths?: Record<string, number>
): CGLOverlayResult {
  try {
    const adjustedVitals: Record<string, CGLAdjustedMetric> = {};
    const adjustedBiomarkers: Record<string, CGLAdjustedMetric> = {};
    let anyApplied = false;
    let anyGated = false;

    const processMetric = (metricName: string, rawValue: number | null): CGLAdjustedMetric => {
      if (rawValue === null || rawValue === 0) {
        return {
          raw: rawValue ?? 0, adjusted: rawValue ?? 0, delta: 0,
          confidence: 0, adjustmentApplied: false, skipReason: 'null_or_zero_raw',
        };
      }

      // Category check
      const category = cglConfigLoader.getCategoryForMetric(cglConfig, metricName);
      if (!category) {
        return {
          raw: rawValue, adjusted: rawValue, delta: 0,
          confidence: context.signalQuality, adjustmentApplied: false, skipReason: 'unmapped_category',
        };
      }

      // Derive coefficient k from deltas (simplified: 1 + delta)
      let coeffK = 1.0;
      if (coeffDeltas) {
        coeffK = 1.0 + getDeltaForMetric(metricName, coeffDeltas);
      }

      const deviceTruth = deviceTruths?.[metricName];
      const result = applyCalibratedCoefficient(
        rawValue, coeffK, context.signalQuality, metricName, calConfig, deviceTruth
      );

      if (result.gated) anyGated = true;
      if (result.deltaApplied !== 0) anyApplied = true;

      return {
        raw: rawValue,
        adjusted: result.adjusted,
        delta: result.deltaApplied,
        confidence: context.signalQuality,
        adjustmentApplied: result.deltaApplied !== 0,
        skipReason: result.gated ? 'confidence_gated' : undefined,
      };
    };

    for (const [name, val] of Object.entries(rawVitals)) {
      adjustedVitals[name] = processMetric(name, val);
    }
    for (const [name, val] of Object.entries(rawBiomarkers)) {
      adjustedBiomarkers[name] = processMetric(name, val);
    }

    const metadata: CGLMetadata = {
      mode: anyGated ? 'calibrated_gated' : (anyApplied ? 'calibrated_passive' : 'uncalibrated_raw'),
      coeffVersion: coeffDeltas?.coeffVersion ?? 'none',
      configVersion: cglConfig.configVersion,
      adjustmentApplied: anyApplied,
    };

    return { vitals: adjustedVitals, biomarkers: adjustedBiomarkers, metadata };
  } catch (error) {
    console.error('❌ CAAE Calibrated: Overlay failed, returning raw:', error);
    return buildCalRawFallback(rawVitals, rawBiomarkers, cglConfig.configVersion);
  }
}

/** Extract delta for a metric from MetricAdjustmentDeltas */
function getDeltaForMetric(metricName: string, deltas: MetricAdjustmentDeltas): number {
  switch (metricName) {
    case 'heartRate': return deltas.hrDelta + deltas.ethnicityHrOffset;
    case 'systolicBp': return deltas.bpSystolicDelta + deltas.ethnicityBpOffset;
    case 'diastolicBp': return deltas.bpDiastolicDelta + deltas.ethnicityBpOffset;
    case 'hemoglobin': case 'glucose': case 'hba1c': case 'cholesterol':
      return deltas.bmiMetabolicDelta;
    default: return 0;
  }
}

function buildCalRawFallback(
  rawVitals: Record<string, number | null>,
  rawBiomarkers: Record<string, number | null>,
  configVersion: string
): CGLOverlayResult {
  const toRaw = (values: Record<string, number | null>): Record<string, CGLAdjustedMetric> => {
    const result: Record<string, CGLAdjustedMetric> = {};
    for (const [key, val] of Object.entries(values)) {
      result[key] = {
        raw: val ?? 0, adjusted: val ?? 0, delta: 0,
        confidence: 0, adjustmentApplied: false, skipReason: 'failsafe_fallback',
      };
    }
    return result;
  };
  return {
    vitals: toRaw(rawVitals),
    biomarkers: toRaw(rawBiomarkers),
    metadata: { mode: 'calibrated_gated', coeffVersion: 'failsafe', configVersion, adjustmentApplied: false },
  };
}
