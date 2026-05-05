/**
 * Systolic Peak Regularity Reinforcement (MODULE 2)
 * Time-domain peak regularity scorer for FFT override
 */

import type { HRRawWaveform } from '../types';
import type { PeakRegularityResult } from './types';

/**
 * Score peak regularity and potentially override FFT-based HR
 */
export function scorePeakRegularity(
  waveform: HRRawWaveform,
  hrFromFFT: number,
  fftConfidence: number
): PeakRegularityResult {
  const { greenChannel, fps } = waveform;

  if (greenChannel.length < fps * 3) {
    return {
      hr_original: hrFromFFT,
      hr_corrected: hrFromFFT,
      time_domain_score: 0,
      freq_domain_score: fftConfidence,
      override_applied: false,
      peak_interval_variance: 0,
      upstroke_sharpness: 0,
      periodicity_score: 0
    };
  }

  // Find peaks with systolic upstroke detection
  const peaks = detectSystolicPeaks(greenChannel, fps);
  
  if (peaks.length < 3) {
    return {
      hr_original: hrFromFFT,
      hr_corrected: hrFromFFT,
      time_domain_score: 0,
      freq_domain_score: fftConfidence,
      override_applied: false,
      peak_interval_variance: Infinity,
      upstroke_sharpness: 0,
      periodicity_score: 0
    };
  }

  // Calculate peak-to-peak interval variance
  const intervals = calculatePeakIntervals(peaks, fps);
  const intervalVariance = calculateVariance(intervals);
  const intervalVarianceNorm = Math.max(0, 1 - intervalVariance / 5000);

  // Calculate upstroke sharpness
  const upstrokeSharpness = calculateUpstrokeSharpness(greenChannel, peaks);

  // Calculate beat periodicity score
  const periodicityScore = calculatePeriodicityScore(intervals);

  // Combined time-domain score
  const timeDomainScore = (
    0.4 * intervalVarianceNorm +
    0.3 * upstrokeSharpness +
    0.3 * periodicityScore
  );

  // Calculate HR from time-domain peaks
  const meanInterval = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  const hrFromPeaks = 60000 / meanInterval;

  // Decide whether to override FFT
  const shouldOverride = timeDomainScore > fftConfidence && 
                         periodicityScore > 0.6 &&
                         intervalVarianceNorm > 0.5;

  const hrCorrected = shouldOverride ? hrFromPeaks : hrFromFFT;

  return {
    hr_original: hrFromFFT,
    hr_corrected: Math.round(hrCorrected * 10) / 10,
    time_domain_score: Math.round(timeDomainScore * 100) / 100,
    freq_domain_score: fftConfidence,
    override_applied: shouldOverride,
    peak_interval_variance: Math.round(intervalVariance * 10) / 10,
    upstroke_sharpness: Math.round(upstrokeSharpness * 100) / 100,
    periodicity_score: Math.round(periodicityScore * 100) / 100
  };
}

/**
 * Detect systolic peaks with upstroke analysis
 */
function detectSystolicPeaks(signal: number[], fps: number): number[] {
  const peaks: number[] = [];
  const minPeakDistance = Math.floor(fps * 0.35); // Max ~170 BPM
  
  // Compute first derivative (upstroke detection)
  const derivative: number[] = [];
  for (let i = 1; i < signal.length; i++) {
    derivative.push(signal[i] - signal[i - 1]);
  }

  // Find local maxima with sharp upstroke
  for (let i = minPeakDistance; i < signal.length - minPeakDistance; i++) {
    // Check for local maximum
    let isLocalMax = true;
    for (let j = i - 3; j <= i + 3; j++) {
      if (j !== i && j >= 0 && j < signal.length && signal[j] >= signal[i]) {
        isLocalMax = false;
        break;
      }
    }

    if (!isLocalMax) continue;

    // Check for sharp upstroke (positive derivative before peak)
    const upstroke = derivative.slice(Math.max(0, i - 5), i);
    const hasSharpUpstroke = upstroke.some(d => d > 0);

    if (hasSharpUpstroke) {
      // Enforce minimum distance from last peak
      if (peaks.length === 0 || i - peaks[peaks.length - 1] >= minPeakDistance) {
        peaks.push(i);
      }
    }
  }

  return peaks;
}

/**
 * Calculate peak intervals in ms
 */
function calculatePeakIntervals(peaks: number[], fps: number): number[] {
  const intervals: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    const intervalSamples = peaks[i] - peaks[i - 1];
    intervals.push((intervalSamples / fps) * 1000);
  }
  return intervals;
}

/**
 * Calculate variance of intervals
 */
function calculateVariance(values: number[]): number {
  if (values.length < 2) return Infinity;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
  return squaredDiffs.reduce((a, b) => a + b, 0) / values.length;
}

/**
 * Calculate upstroke sharpness score
 */
function calculateUpstrokeSharpness(signal: number[], peaks: number[]): number {
  if (peaks.length < 2) return 0;

  let totalSharpness = 0;
  let validPeaks = 0;

  for (const peakIdx of peaks) {
    if (peakIdx < 5 || peakIdx >= signal.length - 5) continue;

    // Look at 5 samples before peak
    const preWindow = signal.slice(peakIdx - 5, peakIdx);
    const peakVal = signal[peakIdx];
    const minPre = Math.min(...preWindow);

    // Sharpness = rise / window size
    const rise = peakVal - minPre;
    const sharpness = rise / 5;

    if (sharpness > 0) {
      totalSharpness += Math.min(1, sharpness / 10); // Normalize
      validPeaks++;
    }
  }

  return validPeaks > 0 ? totalSharpness / validPeaks : 0;
}

/**
 * Calculate periodicity score using autocorrelation
 */
function calculatePeriodicityScore(intervals: number[]): number {
  if (intervals.length < 3) return 0;

  const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  
  // Check how consistent intervals are (coefficient of variation)
  const cv = Math.sqrt(calculateVariance(intervals)) / mean;
  
  // Lower CV = more periodic
  const periodicityScore = Math.max(0, 1 - cv);
  
  return periodicityScore;
}
