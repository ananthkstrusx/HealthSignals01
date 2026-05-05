/**
 * AcuVital One - Population-Baseline Fallback Service
 * 
 * When calibration data is unavailable, provides:
 * - Risk Band + Approximate Value Range (NO numeric outputs)
 * - Range inflation based on temporal variance & bias uncertainty
 * - Confidence capped at Medium
 * - Auto-exit after ≥10 stable scans with convergence
 * 
 * Uses VitalFusion Risk Band tables as reference.
 */

import {
  RiskBandLevel,
  ConfidenceState,
  RiskBandOutput,
  RiskBandDefinition,
  HEART_RATE_RISK_BANDS,
  SYSTOLIC_BP_RISK_BANDS,
  DIASTOLIC_BP_RISK_BANDS,
  HEMOGLOBIN_RISK_BANDS,
  HBA1C_RISK_BANDS,
  SPO2_RISK_BANDS,
  GLUCOSE_RISK_BANDS,
  RESPIRATORY_RISK_INTERPRETATIONS,
  NEURO_RISK_INTERPRETATIONS,
} from '@/config/acuvitalRiskBands.config';

// ============================================================================
// TYPES
// ============================================================================

export type CalibrationMode = 
  | 'population_baseline'  // No user data, using population averages
  | 'early_calibration'    // <10 scans, still converging
  | 'calibrated';          // ≥10 stable scans, fully calibrated

export type MetricType = 
  | 'heart_rate' 
  | 'spo2' 
  | 'respiratory_rate' 
  | 'systolic_bp' 
  | 'diastolic_bp'
  | 'hemoglobin'
  | 'hba1c'
  | 'glucose'
  | 'cholesterol'
  | 'neuro_risk'
  | 'respiratory_risk'
  | 'temperature';

export interface CalibrationState {
  mode: CalibrationMode;
  stableScanCount: number;
  convergenceScore: number; // 0-1, how converged the model is
  temporalVariance: number; // CV% across recent scans
  biasUncertainty: number;  // 0-1, uncertainty in population baseline
  lastCalibrationAt: Date | null;
}

export interface PopulationBaselineOutput extends RiskBandOutput {
  /** Indicates this is a population-baseline estimate */
  isPopulationBaseline: boolean;
  /** Range inflation factor applied */
  rangeInflationFactor: number;
  /** Scans until auto-exit from fallback */
  scansUntilCalibrated: number;
  /** Fallback-specific tooltip */
  fallbackTooltip: string;
  /** Whether demographic-adjusted baselines were used */
  demographicAdjustmentApplied?: boolean;
}

// ============================================================================
// CONFIGURATION
// ============================================================================

/** Minimum stable scans required to exit fallback */
const MIN_STABLE_SCANS_FOR_CALIBRATION = 10;

/** Convergence threshold (CV%) to be considered stable */
const CONVERGENCE_THRESHOLD = 0.12; // 12% CV

/** Maximum range inflation factor */
const MAX_RANGE_INFLATION = 1.5; // 50% wider ranges

/** Minimum range inflation factor (even with perfect stability) */
const MIN_RANGE_INFLATION = 1.1; // 10% wider than normal

/** Bias uncertainty for completely uncalibrated parameters */
const DEFAULT_BIAS_UNCERTAINTY = 0.3;

// ============================================================================
// POPULATION BASELINE RANGES (Based on VitalFusion tables)
// ============================================================================

interface PopulationRange {
  populationMean: number;
  normalMin: number;
  normalMax: number;
  unit: string;
}

const POPULATION_BASELINES: Record<MetricType, PopulationRange> = {
  heart_rate: { populationMean: 72, normalMin: 60, normalMax: 80, unit: 'bpm' },
  spo2: { populationMean: 97, normalMin: 95, normalMax: 100, unit: '%' },
  respiratory_rate: { populationMean: 14, normalMin: 12, normalMax: 18, unit: 'br/min' },
  systolic_bp: { populationMean: 115, normalMin: 100, normalMax: 120, unit: 'mmHg' },
  diastolic_bp: { populationMean: 75, normalMin: 65, normalMax: 80, unit: 'mmHg' },
  hemoglobin: { populationMean: 14.5, normalMin: 13.5, normalMax: 15.5, unit: 'g/dL' },
  hba1c: { populationMean: 5.4, normalMin: 4.8, normalMax: 5.6, unit: '%' },
  glucose: { populationMean: 90, normalMin: 70, normalMax: 100, unit: 'mg/dL' },
  cholesterol: { populationMean: 180, normalMin: 0, normalMax: 200, unit: 'mg/dL' },
  neuro_risk: { populationMean: 20, normalMin: 0, normalMax: 30, unit: 'score' },
  respiratory_risk: { populationMean: 20, normalMin: 0, normalMax: 30, unit: 'score' },
  temperature: { populationMean: 36.8, normalMin: 36.1, normalMax: 37.2, unit: '°C' },
};

const METRIC_RISK_BANDS: Record<MetricType, RiskBandDefinition[] | null> = {
  heart_rate: HEART_RATE_RISK_BANDS,
  spo2: SPO2_RISK_BANDS,
  respiratory_rate: null, // Uses qualitative
  systolic_bp: SYSTOLIC_BP_RISK_BANDS,
  diastolic_bp: DIASTOLIC_BP_RISK_BANDS,
  hemoglobin: HEMOGLOBIN_RISK_BANDS,
  hba1c: HBA1C_RISK_BANDS,
  glucose: GLUCOSE_RISK_BANDS,
  cholesterol: null,
  neuro_risk: null, // Uses qualitative
  respiratory_risk: null, // Uses qualitative
  temperature: null,
};

// ============================================================================
// CALIBRATION STATE MANAGEMENT
// ============================================================================

/**
 * Determine calibration mode based on scan history
 */
export function determineCalibrationMode(
  stableScanCount: number,
  convergenceScore: number
): CalibrationMode {
  if (stableScanCount === 0) {
    return 'population_baseline';
  }
  
  if (stableScanCount >= MIN_STABLE_SCANS_FOR_CALIBRATION && convergenceScore >= (1 - CONVERGENCE_THRESHOLD)) {
    return 'calibrated';
  }
  
  return 'early_calibration';
}

/**
 * Calculate convergence score from temporal variance
 */
export function calculateConvergenceScore(temporalVariance: number): number {
  // Inverse relationship: lower variance = higher convergence
  const normalizedVariance = Math.min(temporalVariance, 0.5); // Cap at 50%
  return Math.max(0, 1 - (normalizedVariance / 0.5));
}

/**
 * Check if auto-exit from fallback should occur
 */
export function shouldExitFallback(state: CalibrationState): boolean {
  return (
    state.stableScanCount >= MIN_STABLE_SCANS_FOR_CALIBRATION &&
    state.convergenceScore >= (1 - CONVERGENCE_THRESHOLD)
  );
}

// ============================================================================
// RANGE INFLATION
// ============================================================================

/**
 * Calculate range inflation factor based on uncertainty
 * 
 * Formula: inflation = 1 + (temporalVariance * 0.5) + (biasUncertainty * 0.5)
 * Capped between MIN_RANGE_INFLATION and MAX_RANGE_INFLATION
 */
export function calculateRangeInflation(
  temporalVariance: number,
  biasUncertainty: number
): number {
  const baseInflation = 1 + (temporalVariance * 0.5) + (biasUncertainty * 0.5);
  return Math.min(MAX_RANGE_INFLATION, Math.max(MIN_RANGE_INFLATION, baseInflation));
}

/**
 * Inflate a value range by the given factor
 */
function inflateRange(
  min: number,
  max: number,
  inflationFactor: number,
  centerValue: number
): { inflatedMin: number; inflatedMax: number } {
  const rangeHalf = (max - min) / 2;
  const inflatedHalf = rangeHalf * inflationFactor;
  
  return {
    inflatedMin: Math.max(0, centerValue - inflatedHalf),
    inflatedMax: centerValue + inflatedHalf,
  };
}

// ============================================================================
// RISK BAND CALCULATION (Fallback Mode)
// ============================================================================

/**
 * Find risk band for a value
 */
function findRiskBandLevel(
  value: number, 
  bands: RiskBandDefinition[]
): RiskBandLevel {
  for (const band of bands) {
    if (value >= band.range.min && value <= band.range.max) {
      return band.level;
    }
  }
  return 'Indeterminate';
}

/**
 * Get qualitative risk interpretation
 */
function getQualitativeRisk(
  score: number,
  interpretations: Record<RiskBandLevel, string>
): { level: RiskBandLevel; interpretation: string } {
  let level: RiskBandLevel;
  if (score <= 30) level = 'Low';
  else if (score <= 50) level = 'Moderate';
  else if (score <= 70) level = 'Elevated';
  else level = 'High';
  
  return { level, interpretation: interpretations[level] };
}

/**
 * Calculate population-baseline fallback output for a metric
 */
export function calculatePopulationBaselineFallback(
  metricType: MetricType,
  estimatedValue: number | null,
  calibrationState: CalibrationState,
  adjustedBaselines?: { populationMean: number; normalMin: number; normalMax: number; unit: string } | null
): PopulationBaselineOutput {
  // Use demographic-adjusted baselines if provided, otherwise generic
  const population = adjustedBaselines 
    ? { ...adjustedBaselines }
    : POPULATION_BASELINES[metricType];
  const riskBands = METRIC_RISK_BANDS[metricType];
  
  const inflationFactor = calculateRangeInflation(
    calibrationState.temporalVariance,
    calibrationState.biasUncertainty
  );
  
  const scansRemaining = Math.max(0, MIN_STABLE_SCANS_FOR_CALIBRATION - calibrationState.stableScanCount);
  
  // Use estimated value if available, otherwise population mean
  const centerValue = estimatedValue ?? population.populationMean;
  
  // Inflate the normal range
  const { inflatedMin, inflatedMax } = inflateRange(
    population.normalMin,
    population.normalMax,
    inflationFactor,
    centerValue
  );
  
  // Determine risk band
  let riskBand: RiskBandLevel = 'Low';
  let valueRange: string;
  let tooltip: string;
  
  if (metricType === 'neuro_risk') {
    const result = getQualitativeRisk(centerValue, NEURO_RISK_INTERPRETATIONS);
    riskBand = result.level;
    valueRange = result.interpretation;
    tooltip = `Population baseline estimate. ${scansRemaining} scans until calibrated.`;
  } else if (metricType === 'respiratory_risk') {
    const result = getQualitativeRisk(centerValue, RESPIRATORY_RISK_INTERPRETATIONS);
    riskBand = result.level;
    valueRange = result.interpretation;
    tooltip = `Population baseline estimate. ${scansRemaining} scans until calibrated.`;
  } else if (riskBands) {
    riskBand = findRiskBandLevel(centerValue, riskBands);
    valueRange = `~${Math.round(inflatedMin)}-${Math.round(inflatedMax)} ${population.unit}`;
    tooltip = `Approximate range based on population baseline. Calibration in progress.`;
  } else {
    // Generic fallback
    valueRange = `~${inflatedMin.toFixed(1)}-${inflatedMax.toFixed(1)} ${population.unit}`;
    tooltip = `Approximate value based on population baseline.`;
  }
  
  // Build fallback tooltip
  const fallbackTooltip = calibrationState.mode === 'population_baseline'
    ? `No personal calibration data. Using population-based estimate with ${Math.round((inflationFactor - 1) * 100)}% wider ranges.`
    : `Early calibration (${calibrationState.stableScanCount}/${MIN_STABLE_SCANS_FOR_CALIBRATION} scans). Ranges widened by ${Math.round((inflationFactor - 1) * 100)}%.`;
  
  return {
    riskBand,
    valueRange,
    confidence: 'Medium', // ALWAYS cap at Medium in fallback mode
    tooltip,
    temporalStabilityPassed: calibrationState.stableScanCount >= 3,
    clinicalAnchorApplied: false,
    isPopulationBaseline: calibrationState.mode === 'population_baseline',
    rangeInflationFactor: inflationFactor,
    scansUntilCalibrated: scansRemaining,
    fallbackTooltip,
    demographicAdjustmentApplied: !!adjustedBaselines,
  };
}

// ============================================================================
// FALLBACK STATE INITIALIZATION
// ============================================================================

/**
 * Create initial calibration state for a new user/metric
 */
export function createInitialCalibrationState(): CalibrationState {
  return {
    mode: 'population_baseline',
    stableScanCount: 0,
    convergenceScore: 0,
    temporalVariance: 0.3, // High initial variance
    biasUncertainty: DEFAULT_BIAS_UNCERTAINTY,
    lastCalibrationAt: null,
  };
}

/**
 * Update calibration state after a new scan
 */
export function updateCalibrationState(
  currentState: CalibrationState,
  newScanVariance: number,
  isStableScan: boolean
): CalibrationState {
  const newStableCount = isStableScan 
    ? currentState.stableScanCount + 1 
    : currentState.stableScanCount;
  
  // Exponential moving average for variance
  const alpha = 0.3;
  const newVariance = alpha * newScanVariance + (1 - alpha) * currentState.temporalVariance;
  
  // Reduce bias uncertainty as more scans accumulate
  const newBiasUncertainty = Math.max(
    0.05, // Minimum 5% uncertainty
    currentState.biasUncertainty * (1 - 0.1 * (isStableScan ? 1 : 0))
  );
  
  const convergenceScore = calculateConvergenceScore(newVariance);
  const mode = determineCalibrationMode(newStableCount, convergenceScore);
  
  return {
    mode,
    stableScanCount: newStableCount,
    convergenceScore,
    temporalVariance: newVariance,
    biasUncertainty: newBiasUncertainty,
    lastCalibrationAt: isStableScan ? new Date() : currentState.lastCalibrationAt,
  };
}

// ============================================================================
// INTEGRATION HELPER
// ============================================================================

/**
 * Determine if fallback should be used for a given metric
 * 
 * @param hasCalibrationData - Whether user has any calibration data
 * @param calibrationState - Current calibration state
 * @param manualMode - Optional manual mode selection by user
 */
export function shouldUseFallback(
  hasCalibrationData: boolean,
  calibrationState: CalibrationState,
  manualMode?: 'calibrated' | 'uncalibrated'
): boolean {
  // If user explicitly selected uncalibrated, always use fallback (population baselines)
  if (manualMode === 'uncalibrated') return true;
  
  // If user explicitly selected calibrated and has data, use calibrated mode
  if (manualMode === 'calibrated' && hasCalibrationData) return false;
  
  // Default automatic behavior
  if (!hasCalibrationData) return true;
  return calibrationState.mode !== 'calibrated';
}

/**
 * Get user-friendly mode label
 */
export function getCalibrationModeLabel(mode: CalibrationMode): string {
  switch (mode) {
    case 'population_baseline':
      return 'Population Baseline';
    case 'early_calibration':
      return 'Early Calibration';
    case 'calibrated':
      return 'Calibrated';
  }
}

/**
 * Get mode badge color (UA theme compatible)
 */
export function getCalibrationModeBadgeClass(mode: CalibrationMode): string {
  switch (mode) {
    case 'population_baseline':
      return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-950/30 dark:text-blue-300 dark:border-blue-800';
    case 'early_calibration':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200 dark:bg-yellow-950/30 dark:text-yellow-300 dark:border-yellow-800';
    case 'calibrated':
      return 'bg-green-100 text-green-800 border-green-200 dark:bg-green-950/30 dark:text-green-300 dark:border-green-800';
  }
}
