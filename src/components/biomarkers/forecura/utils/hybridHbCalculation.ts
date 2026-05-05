import { mean, computeSkewness } from "./signalStats";
import { adaptiveSignalFilter, assessSignalQuality, AdaptiveFilterConfig, normalizeToPhysiologicalRange } from "./advancedSignalProcessing";

type Channels = {
  R: number[];
  G: number[];
  B: number[];
  Y: number[];
};

/**
 * Enhanced HbIndex calculation with adaptive signal processing and wide-range detection
 */
export function computeHbIndexCustom(
  channels: Channels, 
  mi: number, 
  config?: AdaptiveFilterConfig
) {
  const { R, G, B } = channels;
  
  // Apply adaptive filtering for improved accuracy across wide ranges
  const filteredR = config ? adaptiveSignalFilter(R, config) : R;
  const filteredG = config ? adaptiveSignalFilter(G, config) : G;
  const filteredB = config ? adaptiveSignalFilter(B, config) : B;
  
  // Enhanced signal quality assessment
  const signalQuality = config ? assessSignalQuality({ R: filteredR, G: filteredG, B: filteredB, Y: channels.Y }, config) : { confidence: 0.8 };
  
  // Robust mean calculation with outlier handling
  const mean660 = robustMean(filteredR);
  const mean470 = robustMean(filteredB);
  const mean540 = robustMean(filteredG);
  
  // Adaptive alpha/beta weights based on signal quality and demographics
  const qualityBoost = signalQuality.confidence;
  const alpha = (1.0 + (mi ?? 0) * 0.4) * qualityBoost;
  const beta = (0.6 + (mi ?? 0) * 0.2) * qualityBoost;
  
  // Enhanced pulse characteristics analysis
  const pulseSkew = computeSkewness(filteredG);
  const pulseVariability = computePulseVariability(filteredG);
  const spectralFeatures = computeSpectralFeatures(filteredG);
  
  if (mean540 === 0) return 0;
  
  // Multi-domain formula with enhanced features
  let formula = (
    alpha * (mean660 - mean470) / mean540 + 
    beta * pulseSkew + 
    0.1 * pulseVariability + 
    0.05 * spectralFeatures
  );
  
  // Apply demographic and physiological range normalization
  if (config) {
    formula = normalizeToPhysiologicalRange(formula, 'hemoglobin', config);
  }
  
  // Quality-weighted final result
  return formula * Math.min(1.0, signalQuality.confidence + 0.2);
}

// Enhanced helper functions
function robustMean(arr: number[]): number {
  if (!arr.length) return 0;
  
  // Remove outliers using modified Z-score
  const median = arr.slice().sort((a, b) => a - b)[Math.floor(arr.length / 2)];
  const mad = mean(arr.map(x => Math.abs(x - median))); // Median Absolute Deviation
  
  if (mad === 0) return mean(arr);
  
  const modifiedZThreshold = 3.5;
  const filtered = arr.filter(x => Math.abs(0.6745 * (x - median) / mad) < modifiedZThreshold);
  
  return filtered.length > 0 ? mean(filtered) : mean(arr);
}

function computePulseVariability(signal: number[]): number {
  if (signal.length < 10) return 0;
  
  const peaks = findPeaks(signal);
  if (peaks.length < 3) return 0;
  
  const intervals = peaks.slice(1).map((peak, i) => peak - peaks[i]);
  const intervalMean = mean(intervals);
  const intervalVariance = intervals.reduce((sum, interval) => sum + Math.pow(interval - intervalMean, 2), 0) / intervals.length;
  
  return Math.sqrt(intervalVariance) / intervalMean;
}

function computeSpectralFeatures(signal: number[]): number {
  if (signal.length < 20) return 0;
  
  // Simple spectral centroid calculation
  let weightedSum = 0;
  let magnitudeSum = 0;
  
  for (let i = 1; i < signal.length; i++) {
    const magnitude = Math.abs(signal[i] - signal[i-1]);
    weightedSum += i * magnitude;
    magnitudeSum += magnitude;
  }
  
  return magnitudeSum > 0 ? weightedSum / magnitudeSum : 0;
}

function findPeaks(signal: number[]): number[] {
  const peaks: number[] = [];
  const threshold = mean(signal) + 0.5 * Math.sqrt(
    signal.reduce((sum, val) => sum + Math.pow(val - mean(signal), 2), 0) / signal.length
  );
  
  for (let i = 1; i < signal.length - 1; i++) {
    if (signal[i] > signal[i-1] && signal[i] > signal[i+1] && signal[i] > threshold) {
      peaks.push(i);
    }
  }
  return peaks;
}

/**
 * Enhanced adaptive calibration for Hb using MI with demographic considerations
 */
export function calibrateHbIndexCustom(
  hbIndexCustom: number, 
  mi: number, 
  config?: AdaptiveFilterConfig
): number {
  // Base melanin index calibration with smoother transitions
  let baseCalibration: number;
  
  if (mi < 0.15) {
    baseCalibration = hbIndexCustom * (1.10 + mi * 0.5) + (0.2 + mi * 0.8);
  } else if (mi < 0.25) {
    const progress = (mi - 0.15) / 0.10;
    baseCalibration = hbIndexCustom * (1.17 + progress * 0.07) + (0.4 + progress * 0.2);
  } else if (mi < 0.35) {
    const progress = (mi - 0.25) / 0.10;
    baseCalibration = hbIndexCustom * (1.24 + progress * 0.09) + (0.6 + progress * 0.3);
  } else {
    baseCalibration = hbIndexCustom * (1.33 + Math.min(mi - 0.35, 0.2) * 0.5) + (0.9 + Math.min(mi - 0.35, 0.2) * 0.4);
  }
  
  // Apply demographic corrections if config provided
  if (config) {
    const demographicMultiplier = getDemographicHbMultiplier(config);
    const lightingAdjustment = getLightingHbAdjustment(config.lighting);
    const ageAdjustment = getAgeHbAdjustment(config.age);
    
    baseCalibration = baseCalibration * demographicMultiplier * lightingAdjustment * ageAdjustment;
  }
  
  // Ensure physiologically reasonable bounds (8-20 g/dL)
  return Math.max(8.0, Math.min(20.0, baseCalibration));
}

function getDemographicHbMultiplier(config: AdaptiveFilterConfig): number {
  let multiplier = 1.0;
  
  // BMI-based adjustment
  if (config.bmi < 18.5) {
    multiplier *= 0.95; // Slightly lower Hb in underweight
  } else if (config.bmi > 30) {
    multiplier *= 1.05; // Slightly higher in obesity
  }
  
  return multiplier;
}

function getLightingHbAdjustment(lighting: string): number {
  const adjustments: Record<string, number> = {
    'low': 0.92,
    'normal': 1.0,
    'bright': 1.08
  };
  return adjustments[lighting] || 1.0;
}

function getAgeHbAdjustment(age: number): number {
  if (age < 18) return 0.90;        // Lower Hb in children
  if (age >= 18 && age <= 65) return 1.0;  // Normal adult range
  if (age > 65) return 0.95;        // Slightly lower in elderly
  return 1.0;
}
