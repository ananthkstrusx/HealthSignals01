/**
 * Training-Free Stabilization
 * Immediate stabilization methods without requiring model retraining
 */

import { VFSQIResult } from './vfSqiEngine';

export interface StabilizationConfig {
  enableOutlierRejection: boolean;
  enableMedianFiltering: boolean;
  enableWeightDecay: boolean;
  maxChangePercent: number;
  medianWindowSize: number;
}

const DEFAULT_CONFIG: StabilizationConfig = {
  enableOutlierRejection: true,
  enableMedianFiltering: true,
  enableWeightDecay: true,
  maxChangePercent: 20,
  medianWindowSize: 5,
};

// Historical values for median filtering
const valueHistory: Record<string, number[]> = {};

/**
 * Apply training-free stabilization
 */
export const applyStabilization = (
  biomarker: string,
  currentValue: number,
  vfsqi: VFSQIResult,
  config: StabilizationConfig = DEFAULT_CONFIG
): number => {
  let stabilizedValue = currentValue;

  // 1. Dynamic Outlier Rejection
  if (config.enableOutlierRejection) {
    stabilizedValue = applyOutlierRejection(
      biomarker,
      stabilizedValue,
      config.maxChangePercent
    );
  }

  // 2. Median Filtering
  if (config.enableMedianFiltering) {
    stabilizedValue = applyMedianFilter(
      biomarker,
      stabilizedValue,
      config.medianWindowSize
    );
  }

  // 3. Weight Decay for Unstable Channels
  if (config.enableWeightDecay) {
    stabilizedValue = applyWeightDecay(stabilizedValue, vfsqi);
  }

  // 4. Hard Floor/Ceiling
  stabilizedValue = applyHardLimits(biomarker, stabilizedValue);

  return stabilizedValue;
};

/**
 * 1. Dynamic Outlier Rejection
 * If |Current - Previous| > 35% → Cap change to 20%
 */
const applyOutlierRejection = (
  biomarker: string,
  currentValue: number,
  maxChangePercent: number
): number => {
  const history = valueHistory[biomarker];
  if (!history || history.length === 0) {
    // First value, no rejection
    return currentValue;
  }

  const previousValue = history[history.length - 1];
  const percentChange = Math.abs((currentValue - previousValue) / previousValue) * 100;

  if (percentChange > 35) {
    // Cap change to maxChangePercent
    const maxChange = previousValue * (maxChangePercent / 100);
    const direction = currentValue > previousValue ? 1 : -1;
    const cappedValue = previousValue + (direction * maxChange);

    console.log(`📊 Outlier rejected: ${biomarker} ${percentChange.toFixed(1)}% change → capped to ${maxChangePercent}%`);
    return cappedValue;
  }

  return currentValue;
};

/**
 * 2. Median Filtering of Last N Predictions
 */
const applyMedianFilter = (
  biomarker: string,
  currentValue: number,
  windowSize: number
): number => {
  // Initialize history if needed
  if (!valueHistory[biomarker]) {
    valueHistory[biomarker] = [];
  }

  // Add current value
  valueHistory[biomarker].push(currentValue);

  // Keep only last windowSize values
  if (valueHistory[biomarker].length > windowSize) {
    valueHistory[biomarker].shift();
  }

  // Calculate median
  const sorted = [...valueHistory[biomarker]].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];

  return median;
};

/**
 * 3. Weight Decay for Unstable Channel
 * Reduce influence of low-quality channels
 */
const applyWeightDecay = (value: number, vfsqi: VFSQIResult): number => {
  // If rPPG SNR < 5 → reduce by 30%
  if (vfsqi.rppg.snr < 5) {
    return value * 0.7;
  }

  // If facial illumination < 40 → reduce by 30%
  if (vfsqi.facial.illumination < 40) {
    return value * 0.7;
  }

  return value;
};

/**
 * 4. Hard Floor/Ceiling Before Fusion
 */
const applyHardLimits = (biomarker: string, value: number): number => {
  const limits: Record<string, { floor: number; ceiling: number }> = {
    hba1c: { floor: 3.5, ceiling: 14.0 },
    glucose: { floor: 50, ceiling: 400 },
    cholesterol: { floor: 90, ceiling: 400 },
    hemoglobin: { floor: 7.0, ceiling: 20.0 },
    creatinine: { floor: 0.5, ceiling: 5.0 },
    // BP limits for training-free stabilization
    systolic: { floor: 70, ceiling: 200 },
    diastolic: { floor: 40, ceiling: 120 },
    hr: { floor: 40, ceiling: 180 },
  };

  const limit = limits[biomarker.toLowerCase()];
  if (!limit) return value;

  return Math.max(limit.floor, Math.min(limit.ceiling, value));
};

/**
 * Reset stabilization history (for new sessions)
 */
export const resetStabilizationHistory = (): void => {
  Object.keys(valueHistory).forEach(key => {
    valueHistory[key] = [];
  });
  console.log('🔄 Stabilization history reset');
};

/**
 * Get stabilization history (for diagnostics)
 */
export const getStabilizationHistory = (): Record<string, number[]> => {
  return { ...valueHistory };
};
