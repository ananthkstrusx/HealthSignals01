/**
 * Acute Anomaly Gate - Disease Spike Protection
 * 
 * CRITICAL: This module prevents the HR correction pipeline from masking
 * genuine acute health events like tachycardia, arrhythmias, or exercise.
 * 
 * If signal quality is good and HR is elevated, we should NOT correct it
 * as it may represent a real health event that needs attention.
 */

export interface AcuteAnomalyResult {
  detected: boolean;
  level: 'none' | 'warning' | 'critical';
  reason: string;
  deviation: number;
  shouldPreserveRawHR: boolean;
}

export interface AcuteAnomalyConfig {
  // Minimum signal quality to trust an elevated reading
  minSignalQuality: number;
  // Minimum SNR to trust an elevated reading
  minSNR: number;
  // Deviation thresholds (percentage above baseline)
  warningDeviationPercent: number;
  criticalDeviationPercent: number;
  // Minimum HR to consider elevated
  minElevatedHR: number;
}

const DEFAULT_CONFIG: AcuteAnomalyConfig = {
  minSignalQuality: 0.7,
  minSNR: 8,
  warningDeviationPercent: 20,
  criticalDeviationPercent: 40,
  minElevatedHR: 100,
};

/**
 * Check if current HR reading represents a potential acute health event
 * that should NOT be corrected away.
 * 
 * @param currentHR - The current HR reading (bpm)
 * @param baselineHR - User's baseline HR (from ABSE or population, bpm)
 * @param signalQuality - Signal quality score (0-1)
 * @param snr - Signal-to-noise ratio (dB)
 * @param config - Optional configuration overrides
 * @returns AcuteAnomalyResult indicating if this is a real acute event
 */
export function checkAcuteAnomaly(
  currentHR: number,
  baselineHR: number | null,
  signalQuality: number,
  snr: number,
  config: Partial<AcuteAnomalyConfig> = {}
): AcuteAnomalyResult {
  const cfg = { ...DEFAULT_CONFIG, ...config };
  
  // No baseline available - can't assess deviation
  if (baselineHR === null || baselineHR <= 0) {
    return {
      detected: false,
      level: 'none',
      reason: 'No baseline available for comparison',
      deviation: 0,
      shouldPreserveRawHR: false,
    };
  }
  
  // Calculate deviation from baseline
  const deviationPercent = ((currentHR - baselineHR) / baselineHR) * 100;
  
  // HR is not elevated - no acute event
  if (currentHR < cfg.minElevatedHR || deviationPercent < cfg.warningDeviationPercent) {
    return {
      detected: false,
      level: 'none',
      reason: 'HR within normal range or below warning threshold',
      deviation: deviationPercent,
      shouldPreserveRawHR: false,
    };
  }
  
  // HR is elevated - check signal quality
  // If signal is GOOD and HR is elevated, this is likely a REAL acute event
  const hasGoodSignal = signalQuality >= cfg.minSignalQuality && snr >= cfg.minSNR;
  
  if (hasGoodSignal) {
    // Good signal + elevated HR = potential real acute event
    const isCritical = deviationPercent >= cfg.criticalDeviationPercent;
    
    return {
      detected: true,
      level: isCritical ? 'critical' : 'warning',
      reason: `Potential ${isCritical ? 'critical' : 'acute'} tachycardia: HR ${currentHR.toFixed(0)} bpm is ${deviationPercent.toFixed(0)}% above baseline ${baselineHR.toFixed(0)} bpm (signal quality: ${(signalQuality * 100).toFixed(0)}%)`,
      deviation: deviationPercent,
      shouldPreserveRawHR: true, // DON'T correct this - it's likely real!
    };
  }
  
  // Poor signal + elevated HR = could be artifact, allow correction
  return {
    detected: false,
    level: 'none',
    reason: `Elevated HR (${currentHR.toFixed(0)} bpm) but poor signal quality (${(signalQuality * 100).toFixed(0)}%) - allowing correction`,
    deviation: deviationPercent,
    shouldPreserveRawHR: false,
  };
}

/**
 * Get recommendation text for UI display based on anomaly result
 */
export function getAnomalyRecommendation(result: AcuteAnomalyResult): string | null {
  if (!result.detected) return null;
  
  if (result.level === 'critical') {
    return 'Your heart rate is significantly elevated. If you are not exercising, please rest and monitor. Seek medical attention if symptoms persist.';
  }
  
  if (result.level === 'warning') {
    return 'Your heart rate is elevated. This may be normal during activity. Monitor if you are at rest.';
  }
  
  return null;
}
