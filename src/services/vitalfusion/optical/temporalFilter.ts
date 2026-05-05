/**
 * VitalFusion AI - Temporal Signal Filtering
 * Applies moving average and bandpass filtering for rPPG signals
 */

/**
 * Apply moving average smoothing to signal
 */
export function applyMovingAverage(signal: number[], windowSize: number = 5): number[] {
  const smoothed: number[] = [];
  const halfWindow = Math.floor(windowSize / 2);
  
  for (let i = 0; i < signal.length; i++) {
    let sum = 0;
    let count = 0;
    
    for (let j = -halfWindow; j <= halfWindow; j++) {
      const index = i + j;
      if (index >= 0 && index < signal.length) {
        sum += signal[index];
        count++;
      }
    }
    
    smoothed.push(sum / count);
  }
  
  console.log('📊 Moving Average Applied:', {
    windowSize,
    originalLength: signal.length,
    smoothedLength: smoothed.length
  });
  
  return smoothed;
}

/**
 * Simple Butterworth bandpass filter (0.7-4 Hz for heart rate)
 * Simplified implementation for client-side processing
 */
export function applyBandpassFilter(
  signal: number[],
  samplingRate: number = 30,
  lowCutoff: number = 0.7,
  highCutoff: number = 4.0
): number[] {
  // Convert to frequency domain (simplified approach)
  // For production, consider using fft.js library for proper FFT
  
  const filtered = [...signal];
  
  // First-order high-pass (remove DC and very low frequencies)
  const alphaHigh = 1 / (1 + (samplingRate / (2 * Math.PI * lowCutoff)));
  for (let i = 1; i < filtered.length; i++) {
    filtered[i] = alphaHigh * (filtered[i - 1] + signal[i] - signal[i - 1]);
  }
  
  // First-order low-pass (remove high frequency noise)
  const alphaLow = (2 * Math.PI * highCutoff) / (samplingRate + 2 * Math.PI * highCutoff);
  for (let i = 1; i < filtered.length; i++) {
    filtered[i] = alphaLow * signal[i] + (1 - alphaLow) * filtered[i - 1];
  }
  
  console.log('🌊 Bandpass Filter Applied:', {
    samplingRate: `${samplingRate} Hz`,
    range: `${lowCutoff}-${highCutoff} Hz`,
    signalLength: signal.length
  });
  
  return filtered;
}

import { calculateUnifiedSNR } from '../sqi/unifiedSnrCalculator';
import { applyFlickerRejection } from './flickerRejection';
import { applyWaveletDenoising } from './signalDenoising';
import { applyLMSNoiseCancellation } from './adaptiveNoiseCancellation';
import { applyAdaptiveBandpass } from './adaptiveBandpass';

/**
 * Calculate Signal-to-Noise Ratio (SNR)
 * Uses unified SNR calculator for consistent results
 */
export function calculateSNR(signal: number[]): number {
  const snrResult = calculateUnifiedSNR(signal);
  
  console.log('📈 SNR Calculated (Unified):', {
    snr: snrResult.snr_db.toFixed(2) + ' dB',
    signalPower: snrResult.signalPower.toFixed(6),
    noisePower: snrResult.noisePower.toFixed(6),
    method: snrResult.method
  });
  
  return snrResult.snr_db;
}

/**
 * Detect and remove outliers using IQR method
 */
export function removeOutliers(signal: number[]): number[] {
  const sorted = [...signal].sort((a, b) => a - b);
  const q1Index = Math.floor(sorted.length * 0.25);
  const q3Index = Math.floor(sorted.length * 0.75);
  
  const q1 = sorted[q1Index];
  const q3 = sorted[q3Index];
  const iqr = q3 - q1;
  
  const lowerBound = q1 - 1.5 * iqr;
  const upperBound = q3 + 1.5 * iqr;
  
  // Replace outliers with median
  const median = sorted[Math.floor(sorted.length / 2)];
  const cleaned = signal.map(val => {
    if (val < lowerBound || val > upperBound) {
      return median;
    }
    return val;
  });
  
  const outlierCount = signal.filter((val, i) => val !== cleaned[i]).length;
  
  console.log('🧹 Outliers Removed:', {
    outlierCount,
    percentage: ((outlierCount / signal.length) * 100).toFixed(1) + '%',
    bounds: `${lowerBound.toFixed(2)} - ${upperBound.toFixed(2)}`
  });
  
  return cleaned;
}

/**
 * Full temporal filtering pipeline
 */
export function applyTemporalFiltering(
  signal: number[],
  samplingRate: number = 30,
  noiseReference?: number[],
  previousHR?: number
): { filtered: number[]; snr: number; detectedCenterFreq?: number } {
  // Step 1: Remove outliers
  let processed = removeOutliers(signal);
  
  // Step 2: Flicker rejection (detect & remove 50/60Hz lighting artifacts)
  const { filtered: flickerFiltered } = applyFlickerRejection(processed, samplingRate);
  processed = flickerFiltered;
  
  // Step 3: LMS adaptive noise cancellation (if reference available)
  if (noiseReference && noiseReference.length >= processed.length) {
    const { cleanedSignal } = applyLMSNoiseCancellation(processed, noiseReference);
    processed = cleanedSignal;
  }
  
  // Step 4: Adaptive bandpass filter (replaces fixed bandpass)
  const bandpassResult = applyAdaptiveBandpass(processed, samplingRate, previousHR);
  processed = bandpassResult.filtered;
  
  // Step 5: Wavelet denoising (preserve physiological peaks)
  processed = applyWaveletDenoising(processed, undefined, true);
  
  // Step 6: Apply moving average for final smoothing
  processed = applyMovingAverage(processed, 3);
  
  // Calculate final SNR
  const snr = calculateSNR(processed);
  
  console.log('✅ Temporal Filtering Complete:', {
    inputLength: signal.length,
    outputLength: processed.length,
    finalSNR: snr.toFixed(2) + ' dB',
    adaptiveBand: bandpassResult.usingFullBand ? 'full' : bandpassResult.centerFreq.toFixed(2) + ' Hz'
  });
  
  return { filtered: processed, snr, detectedCenterFreq: bandpassResult.centerFreq };
}
