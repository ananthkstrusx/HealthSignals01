/**
 * Stage 2: Signal Quality Index (SQI)
 * Gating mechanism for downstream inference
 */

import { VitalLynxSQI } from './types';

// SQI thresholds
const SQI_THRESHOLDS = {
  insufficient: { max: 0.3 },
  marginal: { min: 0.3, max: 0.5 },
  acceptable: { min: 0.5, max: 0.7 },
  high: { min: 0.7 },
};

// Component weights
const SQI_WEIGHTS = {
  motionStability: 0.25,
  lightingAdequacy: 0.20,
  facialCoverage: 0.20,
  rppgSNR: 0.25,
  frameContinuity: 0.10,
};

// Inference blocking threshold
const INFERENCE_BLOCK_THRESHOLD = 0.35;

export interface SQIInputs {
  motionVectors: number[];
  frameIntensities: number[];
  faceCoverageRatios: number[];
  rppgWaveform: number[];
  frameTimestamps: number[];
  sampleRate?: number;
}

/**
 * Compute Signal Quality Index
 * Returns SQI score and determines if inference should proceed
 */
export function computeSignalQualityIndex(inputs: SQIInputs): VitalLynxSQI {
  const sampleRate = inputs.sampleRate || 30;
  
  // Compute individual components
  const motionStability = computeMotionStabilityScore(inputs.motionVectors);
  const lightingAdequacy = computeLightingAdequacyScore(inputs.frameIntensities);
  const facialCoverage = computeFacialCoverageScore(inputs.faceCoverageRatios);
  const rppgSNR = computeRppgSNRScore(inputs.rppgWaveform);
  const frameContinuity = computeFrameContinuityScore(inputs.frameTimestamps, sampleRate);
  
  // Weighted combination
  const score = 
    SQI_WEIGHTS.motionStability * motionStability +
    SQI_WEIGHTS.lightingAdequacy * lightingAdequacy +
    SQI_WEIGHTS.facialCoverage * facialCoverage +
    SQI_WEIGHTS.rppgSNR * rppgSNR +
    SQI_WEIGHTS.frameContinuity * frameContinuity;
  
  // Determine quality level
  const qualityLevel = determineQualityLevel(score);
  
  // Determine if inference should be blocked
  const shouldBlockInference = score < INFERENCE_BLOCK_THRESHOLD;

  return {
    score: Math.max(0, Math.min(1, score)),
    components: {
      motionStability,
      lightingAdequacy,
      facialCoverage,
      rppgSNR,
      frameContinuity,
    },
    threshold: INFERENCE_BLOCK_THRESHOLD,
    shouldBlockInference,
    qualityLevel,
  };
}

/**
 * Compute motion stability score [0, 1]
 * Lower motion = higher score
 */
function computeMotionStabilityScore(motionVectors: number[]): number {
  if (motionVectors.length === 0) return 0.5; // Neutral if no data
  
  // Normalize motion vectors
  const maxMotion = Math.max(...motionVectors, 0.001);
  const normalized = motionVectors.map(m => m / maxMotion);
  
  // Compute average motion
  const avgMotion = normalized.reduce((a, b) => a + b, 0) / normalized.length;
  
  // Compute variance (instability)
  const variance = normalized.reduce((sum, v) => sum + Math.pow(v - avgMotion, 2), 0) / normalized.length;
  
  // Score: low motion and low variance = high score
  const motionPenalty = avgMotion * 0.6;
  const variancePenalty = Math.sqrt(variance) * 0.4;
  
  return Math.max(0, 1 - motionPenalty - variancePenalty);
}

/**
 * Compute lighting adequacy score [0, 1]
 * Optimal range: 100-500 lux equivalent
 */
function computeLightingAdequacyScore(frameIntensities: number[]): number {
  if (frameIntensities.length === 0) return 0.5;
  
  const avgIntensity = frameIntensities.reduce((a, b) => a + b, 0) / frameIntensities.length;
  
  // Ideal intensity range (normalized 0-255 scale)
  const idealMin = 80;
  const idealMax = 200;
  
  // Score based on proximity to ideal range
  let score: number;
  if (avgIntensity >= idealMin && avgIntensity <= idealMax) {
    score = 1.0;
  } else if (avgIntensity < idealMin) {
    score = Math.max(0, avgIntensity / idealMin);
  } else {
    score = Math.max(0, 1 - (avgIntensity - idealMax) / (255 - idealMax));
  }
  
  // Penalize high variance (flickering)
  const variance = frameIntensities.reduce((sum, v) => sum + Math.pow(v - avgIntensity, 2), 0) / frameIntensities.length;
  const stabilityPenalty = Math.min(0.3, Math.sqrt(variance) / 100);
  
  return Math.max(0, score - stabilityPenalty);
}

/**
 * Compute facial coverage score [0, 1]
 * Based on detected face area ratio
 */
function computeFacialCoverageScore(faceCoverageRatios: number[]): number {
  if (faceCoverageRatios.length === 0) return 0;
  
  // Ideal coverage: 20-40% of frame
  const idealMin = 0.15;
  const idealMax = 0.45;
  
  const avgCoverage = faceCoverageRatios.reduce((a, b) => a + b, 0) / faceCoverageRatios.length;
  
  // Score based on coverage
  let score: number;
  if (avgCoverage >= idealMin && avgCoverage <= idealMax) {
    score = 1.0;
  } else if (avgCoverage < idealMin) {
    score = avgCoverage / idealMin;
  } else {
    score = Math.max(0.5, 1 - (avgCoverage - idealMax) * 2);
  }
  
  // Penalize inconsistent coverage
  const variance = faceCoverageRatios.reduce((sum, v) => sum + Math.pow(v - avgCoverage, 2), 0) / faceCoverageRatios.length;
  const consistencyPenalty = Math.min(0.2, variance * 5);
  
  return Math.max(0, score - consistencyPenalty);
}

/**
 * Compute rPPG SNR score [0, 1]
 */
function computeRppgSNRScore(waveform: number[]): number {
  if (waveform.length < 30) return 0;
  
  // Compute SNR
  const mean = waveform.reduce((a, b) => a + b, 0) / waveform.length;
  const variance = waveform.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / waveform.length;
  const std = Math.sqrt(variance);
  
  const snr = std > 0 ? Math.abs(mean) / std : 0;
  
  // Map SNR to score (log scale)
  // SNR of 3+ is excellent, 1-3 is acceptable, <1 is poor
  const snrDb = 10 * Math.log10(snr + 0.001);
  
  // Normalize to 0-1
  // -10 dB = 0, 10 dB = 1
  return Math.max(0, Math.min(1, (snrDb + 10) / 20));
}

/**
 * Compute frame continuity score [0, 1]
 * Based on consistency of frame timing
 */
function computeFrameContinuityScore(timestamps: number[], expectedSampleRate: number): number {
  if (timestamps.length < 2) return 0.5;
  
  const expectedInterval = 1000 / expectedSampleRate; // ms
  const intervals: number[] = [];
  
  for (let i = 1; i < timestamps.length; i++) {
    intervals.push(timestamps[i] - timestamps[i - 1]);
  }
  
  // Compute deviation from expected interval
  const deviations = intervals.map(i => Math.abs(i - expectedInterval) / expectedInterval);
  const avgDeviation = deviations.reduce((a, b) => a + b, 0) / deviations.length;
  
  // Score: low deviation = high score
  return Math.max(0, 1 - avgDeviation * 2);
}

/**
 * Determine quality level from score
 */
function determineQualityLevel(score: number): 'insufficient' | 'marginal' | 'acceptable' | 'high' {
  if (score < SQI_THRESHOLDS.insufficient.max) return 'insufficient';
  if (score < SQI_THRESHOLDS.marginal.max) return 'marginal';
  if (score < SQI_THRESHOLDS.acceptable.max) return 'acceptable';
  return 'high';
}

/**
 * Check if SQI should gate a specific biomarker type
 */
export function shouldBlockBiomarker(
  sqi: VitalLynxSQI,
  biomarkerType: 'direct_optical' | 'indirect_optical' | 'metabolic' | 'electrolyte'
): boolean {
  // Different thresholds for different biomarker types
  const thresholds: Record<string, number> = {
    direct_optical: 0.3,    // SpO2, HR, RR - lower threshold
    indirect_optical: 0.4,  // Hemoglobin, bilirubin
    metabolic: 0.5,         // Glucose, HbA1c, cholesterol, CRP
    electrolyte: 0.5,       // Sodium, potassium
  };
  
  return sqi.score < thresholds[biomarkerType];
}

/**
 * Get confidence cap based on SQI
 * Final confidence can never exceed SQI
 */
export function getConfidenceCap(sqi: VitalLynxSQI): number {
  return sqi.score;
}
