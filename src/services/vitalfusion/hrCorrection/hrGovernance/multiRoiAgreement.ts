/**
 * Multi-ROI HR Agreement Gate
 * id: spectrasense.hr.multi_roi_agreement
 * 
 * Prevents spatial artifacts from being averaged into lies.
 * If forehead sees 98 bpm and cheek sees 65 → HR suppressed.
 */

import type { MultiRoiAgreementResult } from './types';

/**
 * Check if HR values from multiple ROIs agree
 * @param roiHRValues - HR values from each ROI (e.g., { forehead: 98, cheek: 65 })
 * @param maxDeviationBpm - Maximum allowed deviation between ROIs (default 10 bpm)
 */
export function checkMultiRoiHRAgreement(
  roiHRValues: Record<string, number>,
  maxDeviationBpm: number = 10
): MultiRoiAgreementResult {
  const values = Object.values(roiHRValues).filter(v => v > 0 && isFinite(v));
  
  // Need at least 2 ROIs to check agreement
  if (values.length < 2) {
    return {
      agree: true,
      roiHRValues,
      maxDeviation: 0,
      threshold: maxDeviationBpm,
      reason: values.length === 0 ? 'no_valid_rois' : 'single_roi_only'
    };
  }
  
  const min = Math.min(...values);
  const max = Math.max(...values);
  const deviation = max - min;
  const agree = deviation <= maxDeviationBpm;
  
  if (!agree) {
    const roiDetails = Object.entries(roiHRValues)
      .filter(([, v]) => v > 0)
      .map(([roi, hr]) => `${roi}=${hr.toFixed(0)}`)
      .join(', ');
    console.log(`🚫 ROI DISAGREEMENT: ${roiDetails} (deviation: ${deviation.toFixed(0)} bpm, max: ${maxDeviationBpm})`);
  }
  
  return {
    agree,
    roiHRValues,
    maxDeviation: deviation,
    threshold: maxDeviationBpm,
    reason: agree 
      ? `rois_agree_deviation_${deviation.toFixed(0)}bpm`
      : `hr_roi_disagreement_${deviation.toFixed(0)}bpm_exceeds_max_${maxDeviationBpm}`
  };
}

/**
 * Get the consensus HR from multiple ROIs (only if they agree)
 * @returns Median HR if ROIs agree, null otherwise
 */
export function getConsensusHR(
  roiHRValues: Record<string, number>,
  maxDeviationBpm: number = 10
): { consensus: number | null; agreement: MultiRoiAgreementResult } {
  const agreement = checkMultiRoiHRAgreement(roiHRValues, maxDeviationBpm);
  
  if (!agreement.agree) {
    return { consensus: null, agreement };
  }
  
  const values = Object.values(roiHRValues).filter(v => v > 0 && isFinite(v));
  if (values.length === 0) {
    return { consensus: null, agreement };
  }
  
  // Return median
  values.sort((a, b) => a - b);
  const mid = Math.floor(values.length / 2);
  const consensus = values.length % 2 === 0
    ? (values[mid - 1] + values[mid]) / 2
    : values[mid];
  
  return { consensus, agreement };
}

/**
 * Weight ROI HR values by their reliability
 * Forehead typically more reliable than cheek
 */
export function getWeightedROIConsensus(
  roiHRValues: Record<string, number>,
  roiWeights: Record<string, number> = {
    forehead: 1.5,
    cheek_left: 1.0,
    cheek_right: 1.0,
    nose: 0.8
  }
): number | null {
  let weightedSum = 0;
  let totalWeight = 0;
  
  for (const [roi, hr] of Object.entries(roiHRValues)) {
    if (hr > 0 && isFinite(hr)) {
      const weight = roiWeights[roi] || 1.0;
      weightedSum += hr * weight;
      totalWeight += weight;
    }
  }
  
  if (totalWeight === 0) return null;
  return weightedSum / totalWeight;
}
