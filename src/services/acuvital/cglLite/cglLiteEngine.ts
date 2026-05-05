/**
 * CGL-Lite: Coefficient Governance Overlay Engine
 * 
 * Stateless overlay that wraps raw AcuVital estimation outputs with
 * bounded, coefficient-aware adjustments. Zero hard-coded values —
 * all limits, thresholds, and biases come from CGLConfig (database).
 * 
 * Adjusted Metric = Raw Metric × (1 + Δ)
 * Where Δ is clamped within category bounds from config.
 */

import type {
  CGLConfig,
  CGLAdjustedMetric,
  CGLContext,
  CGLMetadata,
  CGLOverlayResult,
} from './types';
import type { MetricAdjustmentDeltas } from './coefficientReader';
import { cglConfigLoader } from './cglConfigLoader';

/**
 * Apply the CGL-Lite overlay to raw vital and biomarker values.
 * 
 * @param rawVitals - Raw vital values keyed by metric name
 * @param rawBiomarkers - Raw biomarker values keyed by metric name
 * @param config - Active CGL config from database
 * @param coeffDeltas - Learned coefficient deltas (null = no coefficient adjustment)
 * @param context - Region/phenotype/signal quality context
 * @returns CGLOverlayResult with both raw and adjusted values
 */
export function applyCGLOverlay(
  rawVitals: Record<string, number | null>,
  rawBiomarkers: Record<string, number | null>,
  config: CGLConfig,
  coeffDeltas: MetricAdjustmentDeltas | null,
  context: CGLContext
): CGLOverlayResult {
  try {
    const adjustedVitals: Record<string, CGLAdjustedMetric> = {};
    const adjustedBiomarkers: Record<string, CGLAdjustedMetric> = {};
    let anyAdjustmentApplied = false;

    // Process vitals
    for (const [metricName, rawValue] of Object.entries(rawVitals)) {
      const result = adjustMetric(metricName, rawValue, config, coeffDeltas, context);
      adjustedVitals[metricName] = result;
      if (result.adjustmentApplied) anyAdjustmentApplied = true;
    }

    // Process biomarkers
    for (const [metricName, rawValue] of Object.entries(rawBiomarkers)) {
      const result = adjustMetric(metricName, rawValue, config, coeffDeltas, context);
      adjustedBiomarkers[metricName] = result;
      if (result.adjustmentApplied) anyAdjustmentApplied = true;
    }

    const metadata: CGLMetadata = {
      mode: anyAdjustmentApplied ? 'uncalibrated_enhanced' : 'uncalibrated_raw',
      coeffVersion: coeffDeltas?.coeffVersion ?? 'none',
      configVersion: config.configVersion,
      adjustmentApplied: anyAdjustmentApplied,
    };

    return { vitals: adjustedVitals, biomarkers: adjustedBiomarkers, metadata };
  } catch (error) {
    // FAIL-SAFE: Any error → return raw values untouched
    console.error('❌ CGL-Lite: Overlay failed, returning raw values:', error);
    return buildRawFallback(rawVitals, rawBiomarkers, config.configVersion);
  }
}

/**
 * Adjust a single metric value using the CGL overlay logic.
 */
function adjustMetric(
  metricName: string,
  rawValue: number | null,
  config: CGLConfig,
  coeffDeltas: MetricAdjustmentDeltas | null,
  context: CGLContext
): CGLAdjustedMetric {
  // Null raw = no adjustment possible
  if (rawValue === null || rawValue === 0) {
    return {
      raw: rawValue ?? 0,
      adjusted: rawValue ?? 0,
      delta: 0,
      confidence: 0,
      adjustmentApplied: false,
      skipReason: 'null_or_zero_raw',
    };
  }

  // Look up category from config
  const category = cglConfigLoader.getCategoryForMetric(config, metricName);
  if (!category) {
    return {
      raw: rawValue,
      adjusted: rawValue,
      delta: 0,
      confidence: context.signalQuality,
      adjustmentApplied: false,
      skipReason: 'unmapped_category',
    };
  }

  // Confidence gating: check threshold from config
  const confidenceThreshold = config.confidenceThresholds[category];
  if (confidenceThreshold !== undefined && context.signalQuality < confidenceThreshold) {
    return {
      raw: rawValue,
      adjusted: rawValue,
      delta: 0,
      confidence: context.signalQuality,
      adjustmentApplied: false,
      skipReason: 'below_confidence_threshold',
    };
  }

  // Compute total delta from all sources
  let totalDelta = 0;

  // 1. Coefficient-derived delta
  if (coeffDeltas) {
    totalDelta += getCoeffDeltaForMetric(metricName, coeffDeltas);
  }

  // 2. Region bias
  if (context.regionKey) {
    const regionBias = config.regionBiases[context.regionKey];
    if (regionBias) {
      totalDelta += getRegionDeltaForMetric(metricName, regionBias);
    }
  }

  // 3. Phenotype biases (cumulative)
  if (context.phenotypeKeys) {
    for (const phenoKey of context.phenotypeKeys) {
      const phenoBias = config.phenotypeBiases[phenoKey];
      if (phenoBias) {
        totalDelta += getPhenotypeDeltaForMetric(metricName, phenoBias);
      }
    }
  }

  // Clamp delta within category bounds from config
  const maxDelta = config.adjustmentLimits[category];
  if (maxDelta !== undefined) {
    totalDelta = Math.max(-maxDelta, Math.min(maxDelta, totalDelta));
  }

  // Apply: adjusted = raw × (1 + delta)
  const adjusted = rawValue * (1 + totalDelta);

  return {
    raw: rawValue,
    adjusted,
    delta: totalDelta,
    confidence: context.signalQuality,
    adjustmentApplied: totalDelta !== 0,
  };
}

/**
 * Extract the relevant coefficient delta for a given metric.
 */
function getCoeffDeltaForMetric(metricName: string, deltas: MetricAdjustmentDeltas): number {
  switch (metricName) {
    case 'heartRate':
      return deltas.hrDelta + deltas.ethnicityHrOffset;
    case 'systolicBp':
      return deltas.bpSystolicDelta + deltas.ethnicityBpOffset;
    case 'diastolicBp':
      return deltas.bpDiastolicDelta + deltas.ethnicityBpOffset;
    case 'hemoglobin':
    case 'glucose':
    case 'hba1c':
    case 'cholesterol':
      return deltas.bmiMetabolicDelta;
    default:
      return 0;
  }
}

/**
 * Extract region bias delta for a metric. Bias keys use k_{metric}_bias naming.
 */
function getRegionDeltaForMetric(metricName: string, regionBias: Record<string, number>): number {
  const keyMap: Record<string, string> = {
    heartRate: 'k_hr_bias',
    systolicBp: 'k_bp_bias',
    diastolicBp: 'k_bp_bias',
    spo2: 'k_spo2_bias',
    respiratoryRate: 'k_rr_bias',
    temperature: 'k_temp_bias',
  };
  const biasKey = keyMap[metricName];
  return biasKey ? (regionBias[biasKey] ?? 0) : 0;
}

/**
 * Extract phenotype bias delta for a metric.
 */
function getPhenotypeDeltaForMetric(metricName: string, phenoBias: Record<string, number>): number {
  const keyMap: Record<string, string[]> = {
    heartRate: ['k_hr_bias'],
    systolicBp: ['k_bp_bias'],
    diastolicBp: ['k_bp_bias'],
    spo2: ['k_spo2_correction', 'k_skin_gain'],
    hemoglobin: ['k_skin_gain', 'k_metabolic_bias'],
    glucose: ['k_metabolic_bias'],
    hba1c: ['k_metabolic_bias'],
    cholesterol: ['k_metabolic_bias'],
  };
  const biasKeys = keyMap[metricName] ?? [];
  let total = 0;
  for (const key of biasKeys) {
    total += phenoBias[key] ?? 0;
  }
  return total;
}

/**
 * Build a raw fallback result when overlay fails (fail-safe).
 */
function buildRawFallback(
  rawVitals: Record<string, number | null>,
  rawBiomarkers: Record<string, number | null>,
  configVersion: string
): CGLOverlayResult {
  const toRaw = (values: Record<string, number | null>): Record<string, CGLAdjustedMetric> => {
    const result: Record<string, CGLAdjustedMetric> = {};
    for (const [key, val] of Object.entries(values)) {
      result[key] = {
        raw: val ?? 0,
        adjusted: val ?? 0,
        delta: 0,
        confidence: 0,
        adjustmentApplied: false,
        skipReason: 'failsafe_fallback',
      };
    }
    return result;
  };

  return {
    vitals: toRaw(rawVitals),
    biomarkers: toRaw(rawBiomarkers),
    metadata: {
      mode: 'uncalibrated_raw',
      coeffVersion: 'failsafe',
      configVersion,
      adjustmentApplied: false,
    },
  };
}
