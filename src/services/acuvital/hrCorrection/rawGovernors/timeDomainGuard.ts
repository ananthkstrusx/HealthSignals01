/**
 * Rule 6: Raw Temporal Peak Validation (Time-Domain Guard)
 * id: spectrasense.raw.hr.time_domain_guard
 * 
 * Problem fixed: FFT choosing non-pulse oscillation
 * Action: Confirm time-domain pulse spacing matches FFT result
 * 
 * This alone will reject many 95–100 bpm artifacts.
 */

import type { TimeDomainValidationResult } from './types';
import { RAW_GOVERNOR_IDS, RAW_LOG_REASONS } from './types';

// Default thresholds
const IBI_VARIANCE_THRESHOLD = 0.25;  // Max allowed IBI variance (normalized)
const HR_MISMATCH_THRESHOLD_BPM = 15; // Max allowed difference between FFT and time-domain HR

/**
 * Validate FFT HR candidate against time-domain pulse peak analysis
 * If time-domain doesn't match FFT, the FFT result is likely wrong
 */
export function validateTimeDomain(
  signal: number[],
  fps: number,
  fftHrCandidateBpm: number,
  ibiVarianceThreshold: number = IBI_VARIANCE_THRESHOLD,
  hrMismatchThreshold: number = HR_MISMATCH_THRESHOLD_BPM
): TimeDomainValidationResult {
  const result: TimeDomainValidationResult = {
    pulsesPeaksDetected: 0,
    medianIBI: 0,
    ibiVariance: 0,
    hrFromTimeDomain: 0,
    validated: false,
    reason: '',
    logReason: RAW_LOG_REASONS.TIME_DOMAIN_FAILED
  };

  if (signal.length < fps * 3) {
    result.reason = 'Insufficient signal length for time-domain validation';
    return result;
  }

  try {
    // Step 1: Detect pulse peaks in time domain
    const peaks = detectPulsePeaks(signal, fps, fftHrCandidateBpm);
    result.pulsesPeaksDetected = peaks.length;

    if (peaks.length < 3) {
      result.reason = `Too few peaks detected (${peaks.length}), need at least 3`;
      console.log(`❌ [${RAW_GOVERNOR_IDS.TIME_DOMAIN_GUARD}] ${result.reason}`);
      return result;
    }

    // Step 2: Calculate inter-beat intervals (IBI)
    const ibis: number[] = [];
    for (let i = 1; i < peaks.length; i++) {
      const ibiSamples = peaks[i] - peaks[i - 1];
      const ibiMs = (ibiSamples / fps) * 1000;
      ibis.push(ibiMs);
    }

    // Step 3: Calculate median IBI
    const sortedIbis = [...ibis].sort((a, b) => a - b);
    const medianIbi = sortedIbis.length % 2 === 0
      ? (sortedIbis[sortedIbis.length / 2 - 1] + sortedIbis[sortedIbis.length / 2]) / 2
      : sortedIbis[Math.floor(sortedIbis.length / 2)];
    
    result.medianIBI = medianIbi;

    // Step 4: Calculate IBI variance (normalized)
    const ibiMean = ibis.reduce((a, b) => a + b, 0) / ibis.length;
    const ibiVariance = ibis.reduce((a, b) => a + (b - ibiMean) ** 2, 0) / ibis.length;
    const ibiStd = Math.sqrt(ibiVariance);
    const normalizedVariance = ibiStd / ibiMean; // Coefficient of variation
    result.ibiVariance = normalizedVariance;

    // Step 5: Calculate HR from time domain
    const hrFromTimeDomain = 60000 / medianIbi; // ms to BPM
    result.hrFromTimeDomain = hrFromTimeDomain;

    // Step 6: Validate constraints
    const varianceOk = normalizedVariance < ibiVarianceThreshold;
    const hrMatch = Math.abs(hrFromTimeDomain - fftHrCandidateBpm) < hrMismatchThreshold;

    // Step 7: Determine validation result
    if (!varianceOk) {
      result.reason = `IBI variance too high: ${normalizedVariance.toFixed(3)} > ${ibiVarianceThreshold}`;
      result.validated = false;
      result.logReason = RAW_LOG_REASONS.TIME_DOMAIN_FAILED;
    } else if (!hrMatch) {
      result.reason = `Time-domain HR (${hrFromTimeDomain.toFixed(1)}) differs from FFT (${fftHrCandidateBpm.toFixed(1)}) by ${Math.abs(hrFromTimeDomain - fftHrCandidateBpm).toFixed(1)} bpm`;
      result.validated = false;
      result.logReason = RAW_LOG_REASONS.TIME_DOMAIN_FAILED;
    } else {
      result.reason = 'Time-domain validation passed';
      result.validated = true;
      result.logReason = RAW_LOG_REASONS.TIME_DOMAIN_VALIDATED;
    }

    console.log(`${result.validated ? '✅' : '❌'} [${RAW_GOVERNOR_IDS.TIME_DOMAIN_GUARD}] ${result.logReason}:`, {
      peaksDetected: peaks.length,
      medianIBI: medianIbi.toFixed(1) + 'ms',
      ibiVariance: normalizedVariance.toFixed(3),
      hrFromTimeDomain: hrFromTimeDomain.toFixed(1),
      fftHrCandidate: fftHrCandidateBpm.toFixed(1),
      hrDifference: Math.abs(hrFromTimeDomain - fftHrCandidateBpm).toFixed(1),
      varianceOk,
      hrMatch,
      validated: result.validated
    });

    return result;
  } catch (error) {
    result.reason = `Time-domain validation error: ${error}`;
    console.error(`❌ [${RAW_GOVERNOR_IDS.TIME_DOMAIN_GUARD}]`, result.reason);
    return result;
  }
}

/**
 * Detect pulse peaks in the signal
 * Uses adaptive thresholding based on expected HR
 */
function detectPulsePeaks(signal: number[], fps: number, expectedHrBpm: number): number[] {
  const peaks: number[] = [];
  
  // Expected interval between peaks
  const expectedInterval = Math.round(fps * 60 / expectedHrBpm);
  const minInterval = Math.round(expectedInterval * 0.5); // Allow 50% faster
  const maxInterval = Math.round(expectedInterval * 1.5); // Allow 50% slower

  // Find local maxima
  for (let i = 2; i < signal.length - 2; i++) {
    // Check if local maximum (using 5-point comparison)
    if (signal[i] > signal[i - 1] && 
        signal[i] > signal[i + 1] &&
        signal[i] > signal[i - 2] &&
        signal[i] > signal[i + 2]) {
      
      // Check interval constraint
      if (peaks.length === 0) {
        peaks.push(i);
      } else {
        const intervalSinceLast = i - peaks[peaks.length - 1];
        
        if (intervalSinceLast >= minInterval) {
          if (intervalSinceLast <= maxInterval) {
            peaks.push(i);
          } else if (signal[i] > signal[peaks[peaks.length - 1]] * 0.7) {
            // Allow longer interval if peak is prominent
            peaks.push(i);
          }
        } else if (signal[i] > signal[peaks[peaks.length - 1]]) {
          // Too close, but higher peak - replace
          peaks[peaks.length - 1] = i;
        }
      }
    }
  }

  return peaks;
}

/**
 * Check if FFT result should be suppressed based on time-domain validation
 */
export function shouldSuppressFFTResult(validationResult: TimeDomainValidationResult): boolean {
  // Suppress if:
  // 1. Too few peaks detected (< 3)
  // 2. IBI variance too high
  // 3. HR mismatch > threshold
  return !validationResult.validated;
}

/**
 * Get time-domain based HR estimate (fallback)
 */
export function getTimeDomainHR(validationResult: TimeDomainValidationResult): number | null {
  if (validationResult.pulsesPeaksDetected >= 3 && 
      validationResult.ibiVariance < IBI_VARIANCE_THRESHOLD) {
    return validationResult.hrFromTimeDomain;
  }
  return null;
}
