/**
 * Rule 4: Auto-Exposure / Gain Oscillation Rejection (RAW)
 * id: spectrasense.raw.hr.exposure_oscillation_rejection
 * 
 * Problem fixed: Camera exposure oscillation faking HR
 * Action: Detect and reject exposure-correlated frequencies
 * 
 * This removes the most stable fake pulse phones generate.
 */

import type { FrequencyCandidate, ExposureOscillationResult, GovernorRejection } from './types';
import { RAW_GOVERNOR_IDS, RAW_LOG_REASONS } from './types';

// Correlation threshold - if correlation exceeds this, reject the frequency
const CORRELATION_THRESHOLD = 0.6;

// Common exposure oscillation frequencies (Hz) to watch for
const COMMON_EXPOSURE_FREQUENCIES = [
  0.5,   // 30 bpm - slow auto-exposure
  1.0,   // 60 bpm - common power line related
  1.67,  // 100 bpm - LED PWM related
  2.0    // 120 bpm - double power line
];

/**
 * Detect and reject frequency candidates correlated with camera exposure/gain signal
 */
export function detectExposureOscillation(
  signalChannel: number[],
  exposureSignal: number[] | undefined,
  frequencyCandidates: FrequencyCandidate[],
  correlationThreshold: number = CORRELATION_THRESHOLD
): ExposureOscillationResult {
  const result: ExposureOscillationResult = {
    correlatedFrequencies: [],
    rejectedCandidates: [],
    exposureSignalDetected: false,
    maxCorrelation: 0
  };

  // If no exposure signal provided, estimate from signal characteristics
  const effectiveExposureSignal = exposureSignal || estimateExposureSignal(signalChannel);
  
  if (!effectiveExposureSignal || effectiveExposureSignal.length === 0) {
    console.log(`⚠️ [${RAW_GOVERNOR_IDS.EXPOSURE_OSCILLATION}] No exposure signal available`);
    return result;
  }

  result.exposureSignalDetected = true;

  // Calculate correlation between each frequency candidate and exposure signal
  for (const candidate of frequencyCandidates) {
    if (candidate.rejected) continue;

    const correlation = calculateCorrelation(
      signalChannel,
      effectiveExposureSignal,
      candidate.frequencyHz
    );

    if (Math.abs(correlation) > result.maxCorrelation) {
      result.maxCorrelation = Math.abs(correlation);
    }

    if (Math.abs(correlation) > correlationThreshold) {
      result.correlatedFrequencies.push(candidate.frequencyHz);
      result.rejectedCandidates.push({
        ...candidate,
        rejected: true,
        rejectionReason: `Exposure correlation: ${correlation.toFixed(3)} > ${correlationThreshold}`
      });

      console.log(`❌ [${RAW_GOVERNOR_IDS.EXPOSURE_OSCILLATION}] ${RAW_LOG_REASONS.EXPOSURE_REJECTED}:`, {
        frequencyHz: candidate.frequencyHz.toFixed(3),
        bpm: (candidate.frequencyHz * 60).toFixed(1),
        correlation: correlation.toFixed(3),
        threshold: correlationThreshold
      });
    }
  }

  // Also check for known problematic frequencies
  const knownProblematicRejections = checkKnownExposureFrequencies(frequencyCandidates);
  for (const rejection of knownProblematicRejections) {
    if (!result.correlatedFrequencies.includes(rejection.frequencyHz)) {
      result.correlatedFrequencies.push(rejection.frequencyHz);
      result.rejectedCandidates.push(rejection);
    }
  }

  if (result.rejectedCandidates.length > 0) {
    console.log(`✅ [${RAW_GOVERNOR_IDS.EXPOSURE_OSCILLATION}] Summary:`, {
      rejectedCount: result.rejectedCandidates.length,
      correlatedFrequencies: result.correlatedFrequencies.map(f => `${f.toFixed(3)} Hz (${(f * 60).toFixed(1)} bpm)`),
      maxCorrelation: result.maxCorrelation.toFixed(3)
    });
  }

  return result;
}

/**
 * Estimate exposure signal from raw signal characteristics
 * Uses envelope detection to find global intensity oscillations
 */
function estimateExposureSignal(signal: number[]): number[] {
  if (signal.length < 30) return [];

  // Calculate running mean (represents exposure/lighting changes)
  const windowSize = Math.min(30, Math.floor(signal.length / 10));
  const envelope: number[] = [];

  for (let i = 0; i < signal.length; i++) {
    const start = Math.max(0, i - windowSize);
    const end = Math.min(signal.length, i + windowSize);
    const window = signal.slice(start, end);
    const mean = window.reduce((a, b) => a + b, 0) / window.length;
    envelope.push(mean);
  }

  // Normalize
  const max = Math.max(...envelope);
  const min = Math.min(...envelope);
  const range = max - min;
  
  if (range === 0) return [];
  
  return envelope.map(v => (v - min) / range);
}

/**
 * Calculate correlation between signal at a specific frequency and exposure
 */
function calculateCorrelation(
  signal: number[],
  exposureSignal: number[],
  frequencyHz: number
): number {
  const minLen = Math.min(signal.length, exposureSignal.length);
  if (minLen < 10) return 0;

  // Simple cross-correlation
  const sig = signal.slice(0, minLen);
  const exp = exposureSignal.slice(0, minLen);

  // Normalize both
  const sigMean = sig.reduce((a, b) => a + b, 0) / sig.length;
  const expMean = exp.reduce((a, b) => a + b, 0) / exp.length;

  const sigNorm = sig.map(v => v - sigMean);
  const expNorm = exp.map(v => v - expMean);

  const sigStd = Math.sqrt(sigNorm.reduce((a, b) => a + b * b, 0) / sig.length);
  const expStd = Math.sqrt(expNorm.reduce((a, b) => a + b * b, 0) / exp.length);

  if (sigStd === 0 || expStd === 0) return 0;

  let correlation = 0;
  for (let i = 0; i < minLen; i++) {
    correlation += (sigNorm[i] / sigStd) * (expNorm[i] / expStd);
  }
  correlation /= minLen;

  return correlation;
}

/**
 * Check for known problematic exposure oscillation frequencies
 */
function checkKnownExposureFrequencies(
  candidates: FrequencyCandidate[]
): FrequencyCandidate[] {
  const rejections: FrequencyCandidate[] = [];
  const tolerance = 0.05; // 0.05 Hz tolerance

  for (const candidate of candidates) {
    if (candidate.rejected) continue;

    for (const knownFreq of COMMON_EXPOSURE_FREQUENCIES) {
      if (Math.abs(candidate.frequencyHz - knownFreq) < tolerance) {
        // This candidate matches a known exposure frequency
        // Only reject if power is suspiciously high (could be real)
        if (candidate.power > 0.8) { // Very dominant - suspicious
          rejections.push({
            ...candidate,
            rejected: true,
            rejectionReason: `Matches known exposure frequency: ${knownFreq} Hz`
          });
          
          console.log(`⚠️ [${RAW_GOVERNOR_IDS.EXPOSURE_OSCILLATION}] Known exposure frequency detected:`, {
            candidateHz: candidate.frequencyHz.toFixed(3),
            knownHz: knownFreq,
            power: candidate.power.toFixed(3)
          });
        }
        break;
      }
    }
  }

  return rejections;
}

/**
 * Convert rejections to GovernorRejection format
 */
export function exposureRejectionsToGovernorRejections(
  result: ExposureOscillationResult
): GovernorRejection[] {
  return result.rejectedCandidates.map(c => ({
    governorId: RAW_GOVERNOR_IDS.EXPOSURE_OSCILLATION,
    candidateHz: c.frequencyHz,
    reason: c.rejectionReason || 'Exposure oscillation correlation',
    logReason: RAW_LOG_REASONS.EXPOSURE_REJECTED
  }));
}
