/**
 * Temporal Over-Smoothing Fix (MODULE 4)
 * Multi-window fusion to prevent higher HR attenuation
 */

import type { HRRawWaveform } from '../types';
import type { MultiWindowResult } from './types';
import { computeFFTHeartRate } from '../fftAnalyzer';

/**
 * Compute HR using multiple window sizes and fuse results
 * Replaces single-window smoothing that attenuates higher HRs
 */
export function computeMultiWindowHR(
  waveform: HRRawWaveform
): MultiWindowResult {
  const { greenChannel, fps } = waveform;

  // Compute HR estimates over different windows
  const hr6s = computeWindowedHR(greenChannel, fps, 6);
  const hr8s = computeWindowedHR(greenChannel, fps, 8);
  const hr12s = computeWindowedHR(greenChannel, fps, 12);

  // Filter out invalid estimates
  const validHRs = [hr6s, hr8s, hr12s].filter(hr => hr > 0);

  if (validHRs.length === 0) {
    return {
      hr_6s: 0,
      hr_8s: 0,
      hr_12s: 0,
      hr_median: 0,
      hr_final: 0,
      window_variance: 0
    };
  }

  // Take median of valid estimates (robust to outliers)
  const sorted = [...validHRs].sort((a, b) => a - b);
  const median = sorted[Math.floor(sorted.length / 2)];

  // Calculate variance to assess agreement
  const mean = validHRs.reduce((a, b) => a + b, 0) / validHRs.length;
  const variance = validHRs.reduce((sum, hr) => 
    sum + Math.pow(hr - mean, 2), 0
  ) / validHRs.length;

  // Apply light EMA only after median selection
  const emaAlpha = 0.3;
  const hrFinal = applyLightEMA(median, emaAlpha);

  return {
    hr_6s: Math.round(hr6s * 10) / 10,
    hr_8s: Math.round(hr8s * 10) / 10,
    hr_12s: Math.round(hr12s * 10) / 10,
    hr_median: Math.round(median * 10) / 10,
    hr_final: Math.round(hrFinal * 10) / 10,
    window_variance: Math.round(variance * 10) / 10
  };
}

/**
 * Compute HR from a specific window size
 */
function computeWindowedHR(
  signal: number[],
  fps: number,
  windowSeconds: number
): number {
  const windowSamples = Math.min(signal.length, Math.round(fps * windowSeconds));
  
  if (windowSamples < fps * 2) {
    return 0;
  }

  const windowedSignal = signal.slice(-windowSamples);
  
  // Create minimal waveform object for FFT
  const waveform = {
    timestamps: Array.from({ length: windowSamples }, (_, i) => i * (1000 / fps)),
    greenChannel: windowedSignal,
    fps,
    duration: windowSeconds
  };

  const fftResult = computeFFTHeartRate(waveform);
  
  return fftResult.confidence > 0.2 ? fftResult.hrFromFFT : 0;
}

// EMA state for light smoothing
let emaState: number | null = null;

/**
 * Apply light exponential moving average
 */
function applyLightEMA(value: number, alpha: number): number {
  if (emaState === null) {
    emaState = value;
    return value;
  }

  emaState = alpha * value + (1 - alpha) * emaState;
  return emaState;
}

/**
 * Reset EMA state (call when starting new scan)
 */
export function resetTemporalState(): void {
  emaState = null;
}
