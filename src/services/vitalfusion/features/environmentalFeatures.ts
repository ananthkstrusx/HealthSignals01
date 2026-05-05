/**
 * Stage 1E: Lighting & Motion-Conditioned Features
 * Environmental context for signal conditioning
 */

import { EnvironmentalConditionedFeatures } from './types';
import { getSNRdB } from '../sqi/unifiedSnrCalculator';

const OPTIMAL_LUX_RANGE = { min: 100, max: 1000 };
const MAX_ACCEPTABLE_MOTION = 0.3; // Normalized motion score threshold

/**
 * Extract lighting and motion-conditioned features
 */
export function extractEnvironmentalFeatures(
  rppgWaveform: number[],
  frameIntensities: number[], // Per-frame average intensity
  motionVectors: number[], // Per-frame motion magnitude
  sampleRate: number = 30
): EnvironmentalConditionedFeatures {
  if (!rppgWaveform || rppgWaveform.length < sampleRate * 2) {
    return createEmptyEnvironmentalFeatures();
  }

  // Compute motion-conditioned SNR
  const motionConditionedSNR = computeMotionConditionedSNR(
    rppgWaveform,
    motionVectors,
    sampleRate
  );
  
  // Compute lux-normalized rPPG amplitude
  const luxNormalizedAmplitude = computeLuxNormalizedAmplitude(
    rppgWaveform,
    frameIntensities
  );
  
  // Compute phase jitter score
  const phaseJitterScore = computePhaseJitterScore(rppgWaveform, sampleRate);
  
  // Compute illumination stability
  const illuminationStability = computeIlluminationStability(frameIntensities);
  
  // Compute motion stability
  const motionStability = computeMotionStability(motionVectors);

  return {
    motionConditionedSNR,
    luxNormalizedAmplitude,
    phaseJitterScore,
    illuminationStability,
    motionStability,
  };
}

/**
 * Compute SNR conditioned on motion level
 * Adjusts SNR estimate based on motion artifacts
 */
function computeMotionConditionedSNR(
  waveform: number[],
  motionVectors: number[],
  sampleRate: number
): number {
  // Compute base SNR
  const baseSNR = computeSNR(waveform);
  
  if (motionVectors.length === 0) {
    return baseSNR;
  }
  
  // Normalize motion vectors
  const maxMotion = Math.max(...motionVectors, 0.001);
  const normalizedMotion = motionVectors.map(m => m / maxMotion);
  
  // Compute average motion
  const avgMotion = normalizedMotion.reduce((a, b) => a + b, 0) / normalizedMotion.length;
  
  // Motion penalty factor (higher motion = lower effective SNR)
  const motionPenalty = Math.max(0.2, 1 - avgMotion * 2);
  
  return baseSNR * motionPenalty;
}

/**
 * Compute rPPG amplitude normalized by illumination level
 */
function computeLuxNormalizedAmplitude(
  waveform: number[],
  frameIntensities: number[]
): number {
  if (frameIntensities.length === 0) {
    return 0;
  }
  
  // Estimate lux from frame intensity (approximate)
  const avgIntensity = frameIntensities.reduce((a, b) => a + b, 0) / frameIntensities.length;
  const estimatedLux = avgIntensity * 4; // Rough calibration factor
  
  // Compute rPPG amplitude
  const rppgAmplitude = computePeakToPeak(waveform);
  
  // Normalize by illumination
  // In optimal lighting, amplitude should be higher
  const luxFactor = Math.min(1, Math.max(0.1, 
    (estimatedLux - OPTIMAL_LUX_RANGE.min) / (OPTIMAL_LUX_RANGE.max - OPTIMAL_LUX_RANGE.min)
  ));
  
  // Return lux-normalized amplitude
  return luxFactor > 0 ? rppgAmplitude / (luxFactor + 0.1) : rppgAmplitude;
}

/**
 * Compute phase jitter score
 * Measures instability in beat-to-beat timing
 */
function computePhaseJitterScore(waveform: number[], sampleRate: number): number {
  // Detect peaks
  const peaks = detectPeaks(waveform, sampleRate);
  
  if (peaks.length < 3) {
    return 1; // Maximum jitter (poor quality)
  }
  
  // Compute inter-beat intervals
  const intervals: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    intervals.push(peaks[i] - peaks[i - 1]);
  }
  
  // Compute coefficient of variation of intervals
  const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  if (mean === 0) return 1;
  
  const variance = intervals.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / intervals.length;
  const cv = Math.sqrt(variance) / mean;
  
  // Higher CV = more jitter (normalize to 0-1)
  return Math.min(1, cv * 2);
}

/**
 * Compute illumination stability
 * Measures consistency of lighting across frames
 */
function computeIlluminationStability(frameIntensities: number[]): number {
  if (frameIntensities.length < 10) {
    return 0;
  }
  
  // Compute coefficient of variation
  const mean = frameIntensities.reduce((a, b) => a + b, 0) / frameIntensities.length;
  if (mean === 0) return 0;
  
  const variance = frameIntensities.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / frameIntensities.length;
  const cv = Math.sqrt(variance) / mean;
  
  // Lower CV = more stable (invert and normalize)
  return Math.max(0, 1 - cv * 5);
}

/**
 * Compute motion stability
 * Measures consistency of motion/stillness across frames
 */
function computeMotionStability(motionVectors: number[]): number {
  if (motionVectors.length < 10) {
    return 0;
  }
  
  // Normalize motion vectors
  const maxMotion = Math.max(...motionVectors, 0.001);
  const normalized = motionVectors.map(m => m / maxMotion);
  
  // Compute average motion
  const avgMotion = normalized.reduce((a, b) => a + b, 0) / normalized.length;
  
  // Compute variance of motion
  const variance = normalized.reduce((sum, v) => sum + Math.pow(v - avgMotion, 2), 0) / normalized.length;
  
  // Low motion AND low variance = high stability
  const motionPenalty = Math.max(0, 1 - avgMotion * 2);
  const variancePenalty = Math.max(0, 1 - Math.sqrt(variance) * 3);
  
  return (motionPenalty + variancePenalty) / 2;
}

// Helper: unified frequency-domain SNR (replaces broken mean/std method)
function computeSNR(waveform: number[]): number {
  if (waveform.length === 0) return 0;
  // getSNRdB returns dB; normalize to a rough 0-based scale for this context
  return Math.max(0, getSNRdB(waveform));
}

function computePeakToPeak(waveform: number[]): number {
  if (waveform.length === 0) return 0;
  return Math.max(...waveform) - Math.min(...waveform);
}

function detectPeaks(waveform: number[], sampleRate: number): number[] {
  const peaks: number[] = [];
  const minPeakDistance = Math.floor(sampleRate * 0.4);
  
  for (let i = 2; i < waveform.length - 2; i++) {
    if (waveform[i] > waveform[i - 1] && waveform[i] > waveform[i + 1] &&
        waveform[i] > waveform[i - 2] && waveform[i] > waveform[i + 2]) {
      if (peaks.length === 0 || (i - peaks[peaks.length - 1]) >= minPeakDistance) {
        peaks.push(i);
      }
    }
  }
  
  return peaks;
}

function createEmptyEnvironmentalFeatures(): EnvironmentalConditionedFeatures {
  return {
    motionConditionedSNR: 0,
    luxNormalizedAmplitude: 0,
    phaseJitterScore: 1,
    illuminationStability: 0,
    motionStability: 0,
  };
}
