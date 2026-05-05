/**
 * Rule 7: Raw ROI Agreement Gate
 * id: spectrasense.raw.hr.roi_agreement
 * 
 * Problem fixed: Global lighting artifacts
 * Action: Require spatial coherence of pulse
 * 
 * Lighting artifacts affect all ROIs equally; pulse does not.
 */

import type { RoiAgreementResult, FrequencyCandidate } from './types';
import { RAW_GOVERNOR_IDS, RAW_LOG_REASONS } from './types';
import { RAW_HR_BAND } from './bandConstraint';

// Default tolerance for ROI frequency agreement
const DEFAULT_TOLERANCE_HZ = 0.1;

// Minimum number of ROIs required for agreement check
const MIN_ROIS_REQUIRED = 2;

/**
 * Check that dominant frequencies agree across multiple ROIs
 * If ROIs disagree, the signal is likely lighting artifact, not pulse
 */
export function checkRawRoiAgreement(
  roiSignals: Record<string, number[]> | undefined,
  fps: number,
  toleranceHz: number = DEFAULT_TOLERANCE_HZ
): RoiAgreementResult {
  const result: RoiAgreementResult = {
    agreement: true,  // Default to true if not enough data
    roiFrequencies: {},
    maxDeviation: 0,
    toleranceHz,
    reason: ''
  };

  // Check if we have enough ROIs
  if (!roiSignals) {
    result.reason = 'No ROI signals provided - skipping agreement check';
    console.log(`⚠️ [${RAW_GOVERNOR_IDS.ROI_AGREEMENT}] ${result.reason}`);
    return result;
  }

  const roiNames = Object.keys(roiSignals);
  if (roiNames.length < MIN_ROIS_REQUIRED) {
    result.reason = `Insufficient ROIs (${roiNames.length}/${MIN_ROIS_REQUIRED}) - skipping agreement check`;
    console.log(`⚠️ [${RAW_GOVERNOR_IDS.ROI_AGREEMENT}] ${result.reason}`);
    return result;
  }

  // Extract dominant frequency from each ROI
  for (const roiName of roiNames) {
    const signal = roiSignals[roiName];
    if (signal.length < fps * 2) continue; // Need at least 2 seconds

    const dominantFreq = extractDominantFrequency(signal, fps);
    if (dominantFreq !== null) {
      result.roiFrequencies[roiName] = dominantFreq;
    }
  }

  const validRoiCount = Object.keys(result.roiFrequencies).length;
  if (validRoiCount < MIN_ROIS_REQUIRED) {
    result.reason = `Could not extract frequencies from enough ROIs (${validRoiCount}/${MIN_ROIS_REQUIRED})`;
    return result;
  }

  // Calculate agreement
  const frequencies = Object.values(result.roiFrequencies);
  const minFreq = Math.min(...frequencies);
  const maxFreq = Math.max(...frequencies);
  result.maxDeviation = maxFreq - minFreq;

  // Check if all ROIs agree within tolerance
  result.agreement = result.maxDeviation <= toleranceHz;

  if (result.agreement) {
    result.reason = `ROIs agree: max deviation ${result.maxDeviation.toFixed(3)} Hz <= ${toleranceHz} Hz tolerance`;
    console.log(`✅ [${RAW_GOVERNOR_IDS.ROI_AGREEMENT}] ${RAW_LOG_REASONS.ROI_AGREEMENT_PASSED}:`, {
      roiFrequencies: Object.fromEntries(
        Object.entries(result.roiFrequencies).map(([k, v]) => [k, `${v.toFixed(3)} Hz (${(v * 60).toFixed(1)} bpm)`])
      ),
      maxDeviation: result.maxDeviation.toFixed(3) + ' Hz',
      tolerance: toleranceHz + ' Hz'
    });
  } else {
    result.reason = `ROIs disagree: max deviation ${result.maxDeviation.toFixed(3)} Hz > ${toleranceHz} Hz tolerance - likely lighting artifact`;
    console.log(`❌ [${RAW_GOVERNOR_IDS.ROI_AGREEMENT}] ${RAW_LOG_REASONS.ROI_DISAGREEMENT}:`, {
      roiFrequencies: Object.fromEntries(
        Object.entries(result.roiFrequencies).map(([k, v]) => [k, `${v.toFixed(3)} Hz (${(v * 60).toFixed(1)} bpm)`])
      ),
      maxDeviation: result.maxDeviation.toFixed(3) + ' Hz',
      tolerance: toleranceHz + ' Hz'
    });
  }

  return result;
}

/**
 * Extract dominant frequency from a signal using simple FFT-like analysis
 */
function extractDominantFrequency(signal: number[], fps: number): number | null {
  const n = signal.length;
  if (n < 64) return null;

  // Remove DC component
  const mean = signal.reduce((a, b) => a + b, 0) / n;
  const centered = signal.map(v => v - mean);

  // Simple DFT for dominant frequency in HR band
  const freqResolution = fps / n;
  const minBin = Math.floor(RAW_HR_BAND.MIN_HZ / freqResolution);
  const maxBin = Math.ceil(RAW_HR_BAND.MAX_HZ / freqResolution);

  let maxPower = 0;
  let dominantBin = 0;

  for (let k = minBin; k <= maxBin && k < n / 2; k++) {
    // Calculate power at this frequency bin
    let realPart = 0;
    let imagPart = 0;

    for (let t = 0; t < n; t++) {
      const angle = -2 * Math.PI * k * t / n;
      realPart += centered[t] * Math.cos(angle);
      imagPart += centered[t] * Math.sin(angle);
    }

    const power = realPart * realPart + imagPart * imagPart;

    if (power > maxPower) {
      maxPower = power;
      dominantBin = k;
    }
  }

  if (dominantBin === 0) return null;

  return dominantBin * freqResolution;
}

/**
 * Check if frequency candidates should be rejected based on ROI disagreement
 */
export function filterCandidatesByRoiAgreement(
  candidates: FrequencyCandidate[],
  roiResult: RoiAgreementResult
): FrequencyCandidate[] {
  if (roiResult.agreement) {
    return candidates;
  }

  // Mark candidates as rejected if ROI disagreement detected
  return candidates.map(c => ({
    ...c,
    rejected: true,
    rejectionReason: roiResult.reason
  }));
}

/**
 * Get consensus frequency from ROI agreement
 */
export function getConsensusFrequency(roiResult: RoiAgreementResult): number | null {
  if (!roiResult.agreement) return null;
  
  const frequencies = Object.values(roiResult.roiFrequencies);
  if (frequencies.length === 0) return null;

  // Return median frequency
  const sorted = [...frequencies].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}
