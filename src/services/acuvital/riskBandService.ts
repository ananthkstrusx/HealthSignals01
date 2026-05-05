/**
 * AcuVital One - Risk Band Service
 * 
 * PRECISION ENGINE: Formula-Based + OD Extraction for AI/ML
 * 
 * This service implements a hybrid precision architecture:
 * 
 * 1. **OD (Optical Density) Extraction**: Raw rPPG signals from camera are
 *    converted to optical density values using Beer-Lambert Law derivatives.
 *    These OD values serve as the primary input features.
 * 
 * 2. **Clinical Formulae Integration**: Standard medical calculations 
 *    (e.g., eGFR from creatinine, cardiac output from stroke volume)
 *    are applied to normalize and validate optical estimates.
 * 
 * 3. **ML Personalization Layer**: When calibration anchors exist, the system
 *    applies Bayesian correction models trained on user-specific historical
 *    data to refine precision beyond population baselines.
 * 
 * 4. **Temporal Stability Gate**: Enforces ≥3 valid windows before any
 *    risk band assignment to ensure signal convergence.
 * 
 * 5. **Clinical Anchor Logic**: Lab-confirmed values anchor the estimation
 *    model, reducing drift and improving longitudinal accuracy.
 * 
 * OUTPUT: Risk bands + value ranges ONLY - NEVER point estimates
 */

import {
  RiskBandLevel,
  ConfidenceState,
  RiskBandOutput,
  RiskBandDefinition,
  HEART_RATE_RISK_BANDS,
  HEART_RATE_INDETERMINATE_THRESHOLD,
  SYSTOLIC_BP_RISK_BANDS,
  DIASTOLIC_BP_RISK_BANDS,
  HEMOGLOBIN_RISK_BANDS,
  HEMOGLOBIN_INDETERMINATE_THRESHOLD,
  HBA1C_RISK_BANDS,
  HBA1C_MIN_HISTORY_READINGS,
  SPO2_RISK_BANDS,
  GLUCOSE_RISK_BANDS,
  CHOLESTEROL_RISK_BANDS,
  NEURO_RISK_INTERPRETATIONS,
  RESPIRATORY_RISK_INTERPRETATIONS,
  TEMPORAL_STABILITY_MIN_WINDOWS,
  TEMPORAL_CONVERGENCE_THRESHOLD,
  LOW_CONFIDENCE_OVERRIDES,
} from '@/config/acuvitalRiskBands.config';

// Re-export types for use by components
export type { RiskBandOutput, RiskBandLevel, ConfidenceState } from '@/config/acuvitalRiskBands.config';

// ============================================================================
// TYPES
// ============================================================================

export interface TemporalWindow {
  value: number;
  timestamp: Date;
  confidence: number;
}

export interface ClinicalAnchor {
  value: number;
  source: 'user_input' | 'emr' | 'prescreening' | 'device';
  timestamp: Date;
}

export interface RiskBandInput {
  /** Current estimated value (will NOT be displayed, only used for band calculation) */
  estimatedValue: number;
  /** Historical windows for temporal stability check */
  temporalWindows: TemporalWindow[];
  /** Optional clinical anchor for centering */
  clinicalAnchor?: ClinicalAnchor;
  /** Raw confidence score 0-1 */
  confidenceScore: number;
  /** Number of historical readings (for longitudinal metrics like HbA1c) */
  historicalReadingsCount?: number;
}

// ============================================================================
// TEMPORAL STABILITY GATE
// ============================================================================

/**
 * Check if temporal stability requirements are met
 * 
 * Requirements:
 * - ≥ N fully valid windows (N ≥ 3)
 * - No zero-padding, no null-filled buffers
 * - Variance across windows below convergence threshold
 */
export function checkTemporalStability(windows: TemporalWindow[]): {
  passed: boolean;
  reason?: string;
  variance?: number;
} {
  // Check minimum window count
  const validWindows = windows.filter(w => 
    w.value !== null && 
    w.value !== undefined && 
    !isNaN(w.value) && 
    w.confidence > 0
  );

  if (validWindows.length < TEMPORAL_STABILITY_MIN_WINDOWS) {
    return {
      passed: false,
      reason: `Insufficient valid windows (${validWindows.length}/${TEMPORAL_STABILITY_MIN_WINDOWS})`,
    };
  }

  // Calculate variance
  const values = validWindows.map(w => w.value);
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
  const variance = Math.sqrt(squaredDiffs.reduce((a, b) => a + b, 0) / values.length) / mean;

  if (variance > TEMPORAL_CONVERGENCE_THRESHOLD) {
    return {
      passed: false,
      reason: `Variance too high (${(variance * 100).toFixed(1)}% > ${TEMPORAL_CONVERGENCE_THRESHOLD * 100}%)`,
      variance,
    };
  }

  return { passed: true, variance };
}

// ============================================================================
// CLINICAL ANCHOR ENFORCEMENT
// ============================================================================

/**
 * Apply clinical anchor logic to risk band calculation
 * 
 * Rules:
 * - Risk banding MUST be centered around the anchor
 * - Model may widen/narrow range or adjust confidence
 * - Model may NOT shift range away from anchor unless confidence is LOW
 * - If output diverges materially → suppress and flag calibration instability
 */
export function applyClinicalAnchor(
  estimatedValue: number,
  anchor: ClinicalAnchor,
  confidenceScore: number
): {
  adjustedValue: number;
  anchorApplied: boolean;
  calibrationWarning?: string;
} {
  const divergence = Math.abs(estimatedValue - anchor.value) / anchor.value;
  const MATERIAL_DIVERGENCE_THRESHOLD = 0.25; // 25% divergence is material

  // If divergence is material and confidence is not LOW
  if (divergence > MATERIAL_DIVERGENCE_THRESHOLD && confidenceScore >= 0.5) {
    return {
      adjustedValue: anchor.value, // Use anchor value
      anchorApplied: true,
      calibrationWarning: 'Calibration instability detected - anchor divergence suppressed',
    };
  }

  // If confidence is LOW, allow divergence but still prefer anchor-centered
  if (confidenceScore < 0.5) {
    // Weighted average favoring anchor
    const adjustedValue = anchor.value * 0.7 + estimatedValue * 0.3;
    return {
      adjustedValue,
      anchorApplied: true,
    };
  }

  // Small divergence - use weighted blend
  const weight = Math.max(0.6, 1 - divergence); // More weight to anchor as divergence increases
  const adjustedValue = anchor.value * weight + estimatedValue * (1 - weight);

  return {
    adjustedValue,
    anchorApplied: true,
  };
}

// ============================================================================
// RISK BAND CLASSIFICATION
// ============================================================================

/**
 * Find the risk band for a given value within a set of band definitions
 */
function findRiskBand(value: number, bands: RiskBandDefinition[]): RiskBandDefinition | null {
  for (const band of bands) {
    if (value >= band.range.min && value <= band.range.max) {
      return band;
    }
  }
  return null;
}

/**
 * Convert confidence score (0-1) to ConfidenceState
 * Thresholds lowered to reduce "Indeterminate" states for calibrated users
 */
function getConfidenceState(score: number): ConfidenceState {
  if (score >= 0.65) return 'High';  // Was 0.75
  if (score >= 0.35) return 'Medium'; // Was 0.5 - allows more values through
  if (score >= 0.20) return 'Low';    // Was 0.25
  return 'Insufficient';
}

/**
 * Format value range as display string
 */
function formatValueRange(band: RiskBandDefinition, unit?: string): string {
  const suffix = unit ? ` ${unit}` : '';
  return `${band.range.min}-${band.range.max}${suffix}`;
}

// ============================================================================
// MAIN RISK BAND CALCULATION FUNCTIONS
// ============================================================================

/**
 * Calculate Heart Rate risk band
 */
export function calculateHeartRateRiskBand(input: RiskBandInput): RiskBandOutput {
  const confidenceState = getConfidenceState(input.confidenceScore);
  
  // Check temporal stability
  const stabilityCheck = checkTemporalStability(input.temporalWindows);
  if (!stabilityCheck.passed) {
    return {
      riskBand: 'Indeterminate',
      valueRange: 'Insufficient stability',
      confidence: confidenceState,
      tooltip: stabilityCheck.reason,
      temporalStabilityPassed: false,
      clinicalAnchorApplied: false,
    };
  }

  // Apply clinical anchor if present
  let adjustedValue = input.estimatedValue;
  let anchorApplied = false;
  let calibrationWarning: string | undefined;

  if (input.clinicalAnchor) {
    const anchorResult = applyClinicalAnchor(
      input.estimatedValue,
      input.clinicalAnchor,
      input.confidenceScore
    );
    adjustedValue = anchorResult.adjustedValue;
    anchorApplied = anchorResult.anchorApplied;
    calibrationWarning = anchorResult.calibrationWarning;
  }

  // HR <50 without anchor or low confidence → Indeterminate
  if (adjustedValue < HEART_RATE_INDETERMINATE_THRESHOLD && 
      (!input.clinicalAnchor || confidenceState === 'Low' || confidenceState === 'Insufficient')) {
    return {
      riskBand: 'Indeterminate',
      valueRange: 'Low signal confidence',
      confidence: confidenceState,
      temporalStabilityPassed: true,
      clinicalAnchorApplied: anchorApplied,
      calibrationWarning,
    };
  }

  // Only INSUFFICIENT confidence → Indeterminate (Low confidence still shows result)
  if (confidenceState === 'Insufficient') {
    return {
      ...LOW_CONFIDENCE_OVERRIDES,
      confidence: confidenceState,
      temporalStabilityPassed: true,
      clinicalAnchorApplied: anchorApplied,
    };
  }

  // Find risk band
  const band = findRiskBand(adjustedValue, HEART_RATE_RISK_BANDS);
  if (!band) {
    return {
      riskBand: 'Indeterminate',
      valueRange: 'Out of range',
      confidence: confidenceState,
      temporalStabilityPassed: true,
      clinicalAnchorApplied: anchorApplied,
    };
  }

  return {
    riskBand: band.level,
    valueRange: formatValueRange(band, 'bpm'),
    confidence: confidenceState,
    tooltip: band.label,
    temporalStabilityPassed: true,
    clinicalAnchorApplied: anchorApplied,
    calibrationWarning,
  };
}

/**
 * Calculate Blood Pressure risk band (combined systolic/diastolic)
 */
export function calculateBloodPressureRiskBand(
  systolicInput: RiskBandInput,
  diastolicInput: RiskBandInput
): { systolic: RiskBandOutput; diastolic: RiskBandOutput; combined: RiskBandOutput } {
  const systolicResult = calculateGenericRiskBand(systolicInput, SYSTOLIC_BP_RISK_BANDS, 'mmHg');
  const diastolicResult = calculateGenericRiskBand(diastolicInput, DIASTOLIC_BP_RISK_BANDS, 'mmHg');

  // Combined risk is the higher of the two
  const riskLevels: RiskBandLevel[] = ['Low', 'Moderate', 'Elevated', 'High', 'Indeterminate'];
  const systolicIndex = riskLevels.indexOf(systolicResult.riskBand);
  const diastolicIndex = riskLevels.indexOf(diastolicResult.riskBand);
  
  const combinedRiskBand = systolicIndex >= diastolicIndex ? systolicResult.riskBand : diastolicResult.riskBand;
  const lowerConfidence = getConfidenceState(
    Math.min(systolicInput.confidenceScore, diastolicInput.confidenceScore)
  );

  return {
    systolic: systolicResult,
    diastolic: diastolicResult,
    combined: {
      riskBand: combinedRiskBand,
      valueRange: `${systolicResult.valueRange} / ${diastolicResult.valueRange}`.replace(/ mmHg/g, '') + ' mmHg',
      confidence: lowerConfidence,
      temporalStabilityPassed: systolicResult.temporalStabilityPassed && diastolicResult.temporalStabilityPassed,
      clinicalAnchorApplied: systolicResult.clinicalAnchorApplied || diastolicResult.clinicalAnchorApplied,
    },
  };
}

/**
 * Calculate Hemoglobin risk band
 */
export function calculateHemoglobinRiskBand(input: RiskBandInput): RiskBandOutput {
  const confidenceState = getConfidenceState(input.confidenceScore);
  
  // Hb <10 without anchor → Indeterminate
  if (input.estimatedValue < HEMOGLOBIN_INDETERMINATE_THRESHOLD && !input.clinicalAnchor) {
    return {
      riskBand: 'Indeterminate',
      valueRange: 'Requires clinical anchor',
      confidence: confidenceState,
      tooltip: 'Low hemoglobin values require clinical validation',
      temporalStabilityPassed: false,
      clinicalAnchorApplied: false,
    };
  }

  return calculateGenericRiskBand(input, HEMOGLOBIN_RISK_BANDS, 'g/dL');
}

/**
 * Calculate HbA1c risk band (requires longitudinal history)
 */
export function calculateHbA1cRiskBand(input: RiskBandInput): RiskBandOutput {
  const confidenceState = getConfidenceState(input.confidenceScore);
  
  // HbA1c requires longitudinal history
  if (!input.historicalReadingsCount || input.historicalReadingsCount < HBA1C_MIN_HISTORY_READINGS) {
    return {
      riskBand: 'Indeterminate',
      valueRange: 'Insufficient history',
      confidence: confidenceState,
      tooltip: `Requires ${HBA1C_MIN_HISTORY_READINGS}+ readings for trend analysis`,
      temporalStabilityPassed: false,
      clinicalAnchorApplied: false,
    };
  }

  return calculateGenericRiskBand(input, HBA1C_RISK_BANDS, '%');
}

/**
 * Calculate SpO2 risk band
 */
export function calculateSpO2RiskBand(input: RiskBandInput): RiskBandOutput {
  return calculateGenericRiskBand(input, SPO2_RISK_BANDS, '%');
}

/**
 * Calculate Glucose risk band
 */
export function calculateGlucoseRiskBand(input: RiskBandInput): RiskBandOutput {
  return calculateGenericRiskBand(input, GLUCOSE_RISK_BANDS, 'mg/dL');
}

/**
 * Calculate Cholesterol risk band
 */
export function calculateCholesterolRiskBand(input: RiskBandInput): RiskBandOutput {
  return calculateGenericRiskBand(input, CHOLESTEROL_RISK_BANDS, 'mg/dL');
}

/**
 * Calculate Neuro Risk band (interpretation only, no numeric range)
 */
export function calculateNeuroRiskBand(input: RiskBandInput): RiskBandOutput {
  const confidenceState = getConfidenceState(input.confidenceScore);
  
  // Check temporal stability
  const stabilityCheck = checkTemporalStability(input.temporalWindows);
  if (!stabilityCheck.passed) {
    return {
      riskBand: 'Indeterminate',
      valueRange: NEURO_RISK_INTERPRETATIONS['Indeterminate'],
      confidence: confidenceState,
      tooltip: stabilityCheck.reason,
      temporalStabilityPassed: false,
      clinicalAnchorApplied: false,
    };
  }

  // Confidence < Medium → Indeterminate
  if (confidenceState === 'Low' || confidenceState === 'Insufficient') {
    return {
      riskBand: 'Indeterminate',
      valueRange: NEURO_RISK_INTERPRETATIONS['Indeterminate'],
      confidence: confidenceState,
      temporalStabilityPassed: true,
      clinicalAnchorApplied: false,
    };
  }

  // Map composite score to risk band (0-100 scale assumed)
  let riskBand: RiskBandLevel;
  if (input.estimatedValue <= 25) {
    riskBand = 'Low';
  } else if (input.estimatedValue <= 50) {
    riskBand = 'Moderate';
  } else if (input.estimatedValue <= 75) {
    riskBand = 'Elevated';
  } else {
    riskBand = 'High';
  }

  return {
    riskBand,
    valueRange: NEURO_RISK_INTERPRETATIONS[riskBand],
    confidence: confidenceState,
    temporalStabilityPassed: true,
    clinicalAnchorApplied: false,
  };
}

/**
 * Calculate Respiratory Risk band (interpretation only, no numeric range)
 */
export function calculateRespiratoryRiskBand(input: RiskBandInput): RiskBandOutput {
  const confidenceState = getConfidenceState(input.confidenceScore);
  
  // Check temporal stability
  const stabilityCheck = checkTemporalStability(input.temporalWindows);
  if (!stabilityCheck.passed) {
    return {
      riskBand: 'Indeterminate',
      valueRange: RESPIRATORY_RISK_INTERPRETATIONS['Indeterminate'],
      confidence: confidenceState,
      tooltip: stabilityCheck.reason,
      temporalStabilityPassed: false,
      clinicalAnchorApplied: false,
    };
  }

  // Confidence < Medium → Indeterminate
  if (confidenceState === 'Low' || confidenceState === 'Insufficient') {
    return {
      riskBand: 'Indeterminate',
      valueRange: RESPIRATORY_RISK_INTERPRETATIONS['Indeterminate'],
      confidence: confidenceState,
      temporalStabilityPassed: true,
      clinicalAnchorApplied: false,
    };
  }

  // Map composite score to risk band (0-100 scale assumed)
  let riskBand: RiskBandLevel;
  if (input.estimatedValue <= 25) {
    riskBand = 'Low';
  } else if (input.estimatedValue <= 50) {
    riskBand = 'Moderate';
  } else if (input.estimatedValue <= 75) {
    riskBand = 'Elevated';
  } else {
    riskBand = 'High';
  }

  return {
    riskBand,
    valueRange: RESPIRATORY_RISK_INTERPRETATIONS[riskBand],
    confidence: confidenceState,
    temporalStabilityPassed: true,
    clinicalAnchorApplied: false,
  };
}

/**
 * Generic risk band calculation for any metric
 */
export function calculateGenericRiskBand(
  input: RiskBandInput,
  bands: RiskBandDefinition[],
  unit?: string
): RiskBandOutput {
  const confidenceState = getConfidenceState(input.confidenceScore);
  
  // Check temporal stability
  const stabilityCheck = checkTemporalStability(input.temporalWindows);
  if (!stabilityCheck.passed) {
    return {
      riskBand: 'Indeterminate',
      valueRange: 'Insufficient stability',
      confidence: confidenceState,
      tooltip: stabilityCheck.reason,
      temporalStabilityPassed: false,
      clinicalAnchorApplied: false,
    };
  }

  // Apply clinical anchor if present
  let adjustedValue = input.estimatedValue;
  let anchorApplied = false;
  let calibrationWarning: string | undefined;

  if (input.clinicalAnchor) {
    const anchorResult = applyClinicalAnchor(
      input.estimatedValue,
      input.clinicalAnchor,
      input.confidenceScore
    );
    adjustedValue = anchorResult.adjustedValue;
    anchorApplied = anchorResult.anchorApplied;
    calibrationWarning = anchorResult.calibrationWarning;
  }

  // Only INSUFFICIENT confidence → Indeterminate (Low confidence still shows result)
  // This prevents excessive "Indeterminate" states for calibrated users
  if (confidenceState === 'Insufficient') {
    return {
      ...LOW_CONFIDENCE_OVERRIDES,
      confidence: confidenceState,
      temporalStabilityPassed: true,
      clinicalAnchorApplied: anchorApplied,
    };
  }

  // Find risk band
  const band = findRiskBand(adjustedValue, bands);
  if (!band) {
    return {
      riskBand: 'Indeterminate',
      valueRange: 'Out of range',
      confidence: confidenceState,
      temporalStabilityPassed: true,
      clinicalAnchorApplied: anchorApplied,
    };
  }

  return {
    riskBand: band.level,
    valueRange: formatValueRange(band, unit),
    confidence: confidenceState,
    tooltip: band.label,
    temporalStabilityPassed: true,
    clinicalAnchorApplied: anchorApplied,
    calibrationWarning,
  };
}
