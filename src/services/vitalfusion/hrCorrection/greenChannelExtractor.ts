/**
 * Green Channel PPG Extractor
 * Extracts clean PPG waveform from green channel with preprocessing
 */

import type { HRRawWaveform } from './types';

/**
 * Extract PPG waveform from green channel with auto FPS detection
 */
export function extractGreenChannelPPG(
  greenChannel: number[],
  timestamps?: number[],
  nominalFPS: number = 30
): HRRawWaveform {
  if (greenChannel.length < 10) {
    return {
      timestamps: [],
      greenChannel: [],
      fps: nominalFPS,
      duration: 0
    };
  }

  // Auto-detect actual FPS from timestamps if available
  let detectedFPS = nominalFPS;
  let actualTimestamps: number[] = timestamps || [];
  
  if (timestamps && timestamps.length >= 2) {
    // Calculate actual FPS from timestamp deltas
    const deltas: number[] = [];
    for (let i = 1; i < Math.min(timestamps.length, 100); i++) {
      const delta = timestamps[i] - timestamps[i - 1];
      if (delta > 0 && delta < 1000) { // Valid delta (< 1 second)
        deltas.push(delta);
      }
    }
    
    if (deltas.length > 5) {
      const medianDelta = getMedian(deltas);
      detectedFPS = 1000 / medianDelta;
      
      // Sanity check: FPS should be between 10-120
      if (detectedFPS < 10) detectedFPS = 10;
      if (detectedFPS > 120) detectedFPS = 120;
    }
  } else {
    // Generate timestamps based on nominal FPS
    const intervalMs = 1000 / nominalFPS;
    actualTimestamps = greenChannel.map((_, i) => i * intervalMs);
  }

  // Apply preprocessing pipeline
  const preprocessed = preprocessPPG(greenChannel, detectedFPS);
  
  const duration = greenChannel.length / detectedFPS;

  return {
    timestamps: actualTimestamps,
    greenChannel: preprocessed,
    fps: Math.round(detectedFPS * 10) / 10,
    duration: Math.round(duration * 100) / 100
  };
}

/**
 * Preprocess PPG signal: detrend, bandpass filter, normalize
 */
function preprocessPPG(signal: number[], fps: number): number[] {
  if (signal.length < 5) return signal;

  // Step 1: Remove DC offset (detrend)
  const detrended = detrendSignal(signal);
  
  // Step 2: Apply bandpass filter (0.7-2.0 Hz for HR range 42-120 BPM)
  // CRITICAL: Narrowed from 4.0 Hz to 2.0 Hz to prevent locking onto junk frequencies
  const filtered = bandpassFilter(detrended, fps, 0.7, 2.0);
  
  // Step 3: Normalize to [-1, 1]
  const normalized = normalizeSignal(filtered);
  
  return normalized;
}

/**
 * Remove linear trend from signal
 */
function detrendSignal(signal: number[]): number[] {
  const n = signal.length;
  if (n < 2) return signal;

  // Simple linear detrend using least squares
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += signal[i];
    sumXY += i * signal[i];
    sumX2 += i * i;
  }

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;

  return signal.map((val, i) => val - (slope * i + intercept));
}

/**
 * Simple bandpass filter using moving average approach
 * For HR detection: 0.7-4 Hz covers 42-240 BPM
 */
function bandpassFilter(
  signal: number[], 
  fps: number, 
  lowCutoff: number, 
  highCutoff: number
): number[] {
  // High-pass filter (remove below lowCutoff Hz)
  const highPassed = highpassFilter(signal, fps, lowCutoff);
  
  // Low-pass filter (remove above highCutoff Hz)
  const bandpassed = lowpassFilter(highPassed, fps, highCutoff);
  
  return bandpassed;
}

/**
 * Simple moving average low-pass filter
 */
function lowpassFilter(signal: number[], fps: number, cutoff: number): number[] {
  const windowSize = Math.max(3, Math.round(fps / cutoff / 2));
  const result: number[] = [];
  
  for (let i = 0; i < signal.length; i++) {
    let sum = 0;
    let count = 0;
    for (let j = Math.max(0, i - windowSize); j <= Math.min(signal.length - 1, i + windowSize); j++) {
      sum += signal[j];
      count++;
    }
    result.push(sum / count);
  }
  
  return result;
}

/**
 * High-pass filter using signal minus low-passed version
 */
function highpassFilter(signal: number[], fps: number, cutoff: number): number[] {
  const windowSize = Math.max(5, Math.round(fps / cutoff));
  const lowpassed = lowpassFilter(signal, fps, cutoff / 2);
  
  return signal.map((val, i) => val - lowpassed[i]);
}

/**
 * Normalize signal to [-1, 1] range
 */
function normalizeSignal(signal: number[]): number[] {
  if (signal.length === 0) return signal;
  
  const max = Math.max(...signal);
  const min = Math.min(...signal);
  const range = max - min;
  
  if (range === 0) return signal.map(() => 0);
  
  return signal.map(val => 2 * (val - min) / range - 1);
}

/**
 * Get median value from array
 */
function getMedian(arr: number[]): number {
  const sorted = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
