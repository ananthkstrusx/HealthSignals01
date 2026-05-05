/**
 * Device-Tier HRV Gate
 * id: spectrasense.hrv.device_tier_min_beats
 * role: system
 * stage: pre_estimation
 * applies_to: [HRV]
 * 
 * Section C3: HRV Beat Count Requirement by Device Tier
 * 
 * Rule:
 *   by_device_tier:
 *     HIGH_END: min_valid_beats: 40
 *     MID_RANGE: min_valid_beats: 30
 *     LOW_END: min_valid_beats: 45
 * 
 * on_violation:
 *   - suppress_hrv
 * log_reason: hrv_min_beats_by_device
 */

import { 
  type DeviceTier, 
  getDeviceTierConfig, 
  getCurrentDeviceTierContext,
  DEVICE_TIER_LOG_REASONS 
} from '../hrCorrection/deviceTierClassifier';

export interface HRVBeatCountValidationResult {
  passed: boolean;
  validBeats: number;
  minRequired: number;
  deviceTier: DeviceTier;
  reason: string;
  logReason: string;
}

/**
 * Validate HRV beat count meets device-tier requirements
 * 
 * Different devices require different minimum beat counts:
 * - HIGH_END (60+ fps, 1080p+): 40 beats minimum
 * - MID_RANGE (30-59 fps, 720-1080p): 30 beats minimum
 * - LOW_END (<30 fps, <720p): 45 beats minimum (higher for quality)
 */
export function validateHRVBeatCount(
  validBeats: number,
  deviceTier?: DeviceTier
): HRVBeatCountValidationResult {
  const tier = deviceTier || getCurrentDeviceTierContext().tier;
  const config = getDeviceTierConfig(tier);
  const minRequired = config.minValidBeatsHRV;
  
  const passed = validBeats >= minRequired;
  
  const reason = passed
    ? `hrv_beat_count_sufficient_${validBeats}_>=_${minRequired}_${tier}`
    : `hrv_beat_count_insufficient_${validBeats}_<_${minRequired}_${tier}`;
  
  if (!passed) {
    console.log(`🚫 [HRV_DEVICE_GATE] Beat count ${validBeats} < ${minRequired} for ${tier}`);
  } else {
    console.log(`✅ [HRV_DEVICE_GATE] Beat count ${validBeats} >= ${minRequired} for ${tier}`);
  }
  
  return {
    passed,
    validBeats,
    minRequired,
    deviceTier: tier,
    reason,
    logReason: passed 
      ? 'hrv_beat_count_valid'
      : DEVICE_TIER_LOG_REASONS.HRV_MIN_BEATS_BY_DEVICE
  };
}

/**
 * Validate IBI (Inter-Beat Interval) array for HRV analysis
 * Returns count of valid beats after outlier rejection
 */
export function countValidBeatsForHRV(
  ibiIntervalsMs: number[],
  outlierThresholdFraction: number = 0.15
): {
  totalBeats: number;
  validBeats: number;
  outlierCount: number;
  outlierFraction: number;
} {
  if (ibiIntervalsMs.length === 0) {
    return {
      totalBeats: 0,
      validBeats: 0,
      outlierCount: 0,
      outlierFraction: 0
    };
  }
  
  // Calculate median IBI
  const sortedIbis = [...ibiIntervalsMs].sort((a, b) => a - b);
  const medianIbi = sortedIbis[Math.floor(sortedIbis.length / 2)];
  
  // Count outliers (IBIs deviating > 25% from median)
  const outlierThreshold = medianIbi * 0.25;
  let outlierCount = 0;
  
  for (const ibi of ibiIntervalsMs) {
    if (Math.abs(ibi - medianIbi) > outlierThreshold) {
      outlierCount++;
    }
  }
  
  const totalBeats = ibiIntervalsMs.length;
  const validBeats = totalBeats - outlierCount;
  const outlierFraction = totalBeats > 0 ? outlierCount / totalBeats : 0;
  
  return {
    totalBeats,
    validBeats,
    outlierCount,
    outlierFraction
  };
}

/**
 * Full HRV validity gate combining beat count and outlier checks
 */
export function validateHRVValidity(
  ibiIntervalsMs: number[],
  deviceTier?: DeviceTier
): {
  passed: boolean;
  beatCountResult: HRVBeatCountValidationResult;
  outlierFraction: number;
  reason: string;
} {
  // Count valid beats
  const beatStats = countValidBeatsForHRV(ibiIntervalsMs);
  
  // Validate against device tier requirement
  const beatCountResult = validateHRVBeatCount(beatStats.validBeats, deviceTier);
  
  // Check outlier fraction (max 15% per spec D3)
  const outlierFractionOk = beatStats.outlierFraction <= 0.15;
  
  const passed = beatCountResult.passed && outlierFractionOk;
  
  let reason: string;
  if (!beatCountResult.passed) {
    reason = beatCountResult.reason;
  } else if (!outlierFractionOk) {
    reason = `ibi_outlier_fraction_${beatStats.outlierFraction.toFixed(2)}_>_0.15`;
  } else {
    reason = `hrv_valid_${beatStats.validBeats}_beats_${(beatStats.outlierFraction * 100).toFixed(1)}%_outliers`;
  }
  
  return {
    passed,
    beatCountResult,
    outlierFraction: beatStats.outlierFraction,
    reason
  };
}
