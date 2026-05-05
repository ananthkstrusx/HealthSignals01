/**
 * Rule 2: Respiration-First Extraction (Mandatory)
 * id: spectrasense.raw.rr_first_extraction
 * 
 * Problem fixed: HR = 2×RR confusion
 * Action: Force RR extraction before HR
 * 
 * This ensures we know the RR frequency BEFORE attempting HR extraction,
 * allowing proper harmonic rejection.
 */

import type { RespirationFirstResult } from './types';
import { RAW_GOVERNOR_IDS, RAW_LOG_REASONS } from './types';

// Respiration frequency band (much lower than HR)
const RR_BAND = {
  MIN_HZ: 0.1,   // 6 breaths/min
  MAX_HZ: 0.5    // 30 breaths/min
};

/**
 * Extract respiration rate FIRST, before any HR extraction
 * This is mandatory to enable proper RR harmonic rejection
 */
export function extractRespirationFirst(
  signal: number[],
  fps: number
): RespirationFirstResult {
  if (signal.length < fps * 5) {
    // Need at least 5 seconds for reliable RR extraction
    console.log(`⚠️ [${RAW_GOVERNOR_IDS.RR_FIRST_EXTRACTION}] Insufficient signal length for RR extraction`);
    return {
      rrFrequencyHz: null,
      rrBreathsPerMin: null,
      rrConfidence: 0,
      extractedFirst: true
    };
  }

  try {
    // Apply low-pass filter to isolate respiration band
    const rrFiltered = lowpassForRespiration(signal, fps);
    
    // Find dominant frequency in RR band using zero-crossing or peak detection
    const rrResult = extractRRFromLowFrequency(rrFiltered, fps);
    
    console.log(`🫁 [${RAW_GOVERNOR_IDS.RR_FIRST_EXTRACTION}] ${RAW_LOG_REASONS.RR_EXTRACTED_BEFORE_HR}:`, {
      rrFrequencyHz: rrResult.frequencyHz?.toFixed(3),
      rrBreathsPerMin: rrResult.breathsPerMin?.toFixed(1),
      confidence: rrResult.confidence.toFixed(2),
      band: `${RR_BAND.MIN_HZ}-${RR_BAND.MAX_HZ} Hz`,
      signalDuration: (signal.length / fps).toFixed(1) + 's'
    });

    return {
      rrFrequencyHz: rrResult.frequencyHz,
      rrBreathsPerMin: rrResult.breathsPerMin,
      rrConfidence: rrResult.confidence,
      extractedFirst: true,
      rrPowerSpectrum: rrResult.powerSpectrum
    };
  } catch (error) {
    console.error(`❌ [${RAW_GOVERNOR_IDS.RR_FIRST_EXTRACTION}] RR extraction failed:`, error);
    return {
      rrFrequencyHz: null,
      rrBreathsPerMin: null,
      rrConfidence: 0,
      extractedFirst: true
    };
  }
}

/**
 * Low-pass filter specifically for respiration extraction
 */
function lowpassForRespiration(signal: number[], fps: number): number[] {
  // Very aggressive low-pass to isolate respiration
  // Window size for 0.5 Hz: fps / (0.5 * 2) = fps
  const windowSize = Math.round(fps);
  const result: number[] = new Array(signal.length);
  
  for (let i = 0; i < signal.length; i++) {
    let sum = 0;
    let count = 0;
    const halfWindow = Math.floor(windowSize / 2);
    
    for (let j = Math.max(0, i - halfWindow); j <= Math.min(signal.length - 1, i + halfWindow); j++) {
      sum += signal[j];
      count++;
    }
    result[i] = sum / count;
  }
  
  // Remove DC component
  const mean = result.reduce((a, b) => a + b, 0) / result.length;
  return result.map(v => v - mean);
}

/**
 * Extract RR from low-frequency filtered signal
 * Uses zero-crossing and peak detection methods
 */
function extractRRFromLowFrequency(
  signal: number[],
  fps: number
): { frequencyHz: number | null; breathsPerMin: number | null; confidence: number; powerSpectrum?: number[] } {
  // Method 1: Zero-crossing based
  const zeroCrossings = countZeroCrossings(signal);
  const durationSeconds = signal.length / fps;
  
  // Each breath cycle has 2 zero crossings
  const breathsFromZeroCrossing = zeroCrossings / 2;
  const rrFromZeroCrossing = breathsFromZeroCrossing / durationSeconds * 60; // breaths per minute
  
  // Method 2: Peak-based detection
  const peaks = findRespirationPeaks(signal, fps);
  let rrFromPeaks: number | null = null;
  
  if (peaks.length >= 2) {
    const avgPeakInterval = (peaks[peaks.length - 1] - peaks[0]) / (peaks.length - 1);
    const peakIntervalSeconds = avgPeakInterval / fps;
    rrFromPeaks = 60 / peakIntervalSeconds; // breaths per minute
  }
  
  // Combine methods for confidence
  let finalRR: number;
  let confidence: number;
  
  if (rrFromPeaks && Math.abs(rrFromZeroCrossing - rrFromPeaks) < 5) {
    // Methods agree - high confidence
    finalRR = (rrFromZeroCrossing + rrFromPeaks) / 2;
    confidence = 0.9;
  } else if (rrFromPeaks) {
    // Prefer peak-based when available
    finalRR = rrFromPeaks;
    confidence = 0.7;
  } else {
    finalRR = rrFromZeroCrossing;
    confidence = 0.5;
  }
  
  // Validate within physiological range
  if (finalRR < RR_BAND.MIN_HZ * 60 || finalRR > RR_BAND.MAX_HZ * 60) {
    // Clamp to valid range
    finalRR = Math.max(RR_BAND.MIN_HZ * 60, Math.min(RR_BAND.MAX_HZ * 60, finalRR));
    confidence *= 0.7;
  }
  
  const frequencyHz = finalRR / 60;
  
  return {
    frequencyHz,
    breathsPerMin: finalRR,
    confidence
  };
}

/**
 * Count zero crossings in signal
 */
function countZeroCrossings(signal: number[]): number {
  let crossings = 0;
  for (let i = 1; i < signal.length; i++) {
    if ((signal[i - 1] < 0 && signal[i] >= 0) || (signal[i - 1] >= 0 && signal[i] < 0)) {
      crossings++;
    }
  }
  return crossings;
}

/**
 * Find respiration peaks (maxima)
 */
function findRespirationPeaks(signal: number[], fps: number): number[] {
  const peaks: number[] = [];
  
  // Minimum distance between peaks (for 30 breaths/min, min interval is 2 seconds)
  const minDistance = Math.round(fps * 1.5);
  
  for (let i = 1; i < signal.length - 1; i++) {
    // Check if local maximum
    if (signal[i] > signal[i - 1] && signal[i] > signal[i + 1]) {
      // Check minimum distance from last peak
      if (peaks.length === 0 || i - peaks[peaks.length - 1] >= minDistance) {
        peaks.push(i);
      } else if (signal[i] > signal[peaks[peaks.length - 1]]) {
        // Replace last peak if this one is higher
        peaks[peaks.length - 1] = i;
      }
    }
  }
  
  return peaks;
}

// ════════════════════════════════════════════════════════════════════════
// RR VARIANCE TRACKING (v5.5.0)
// Used by Rest State Gate to ensure RR is stable
// ════════════════════════════════════════════════════════════════════════

const MAX_RR_HISTORY = 20;
let rrHistory: number[] = [];

/**
 * Record RR value for variance tracking.
 * Call this on each RR extraction.
 */
export function recordRRForVariance(rrBreathsPerMin: number): void {
  if (!isNaN(rrBreathsPerMin) && rrBreathsPerMin > 0) {
    rrHistory.push(rrBreathsPerMin);
    if (rrHistory.length > MAX_RR_HISTORY) {
      rrHistory.shift();
    }
  }
}

/**
 * Compute RR variance (standard deviation) from recent readings.
 */
export function computeRRVariance(): number {
  if (rrHistory.length < 5) return 0;
  
  const mean = rrHistory.reduce((a, b) => a + b, 0) / rrHistory.length;
  const variance = rrHistory.reduce((sum, val) => 
    sum + Math.pow(val - mean, 2), 0) / rrHistory.length;
  
  return Math.sqrt(variance); // Standard deviation
}

/**
 * Get the current RR history for debugging.
 */
export function getRRHistory(): number[] {
  return [...rrHistory];
}

/**
 * Reset RR variance tracking state.
 */
export function resetRRVarianceState(): void {
  rrHistory = [];
  console.log(`🔄 [${RAW_GOVERNOR_IDS.RR_FIRST_EXTRACTION}] RR variance state reset`);
}

/**
 * Get the RR frequency for harmonic rejection
 */
export function getRRFrequencyForHarmonicRejection(
  rrResult: RespirationFirstResult
): number | null {
  if (!rrResult.rrFrequencyHz || rrResult.rrConfidence < 0.3) {
    return null;
  }
  return rrResult.rrFrequencyHz;
}
