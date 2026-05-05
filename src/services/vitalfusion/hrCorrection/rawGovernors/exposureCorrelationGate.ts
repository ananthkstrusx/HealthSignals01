/**
 * Exposure Correlation Gate
 * id: spectrasense.pulse.exposure_correlation_gate
 * role: system
 * stage: raw_signal_processing
 * applies_to: [HR]
 * 
 * Problem fixed: Auto-exposure oscillations masquerading as pulse
 * 
 * Rule:
 *   forbid_if:
 *     - corr(rppg_signal, camera_exposure_signal) > 0.6
 * 
 * inputs_required: [camera_exposure_signal]
 * 
 * on_violation:
 *   - suppress_hr_estimation
 * log_reason: exposure_correlated_signal
 */

export interface ExposureCorrelationGateResult {
  passed: boolean;
  correlation: number;
  maxAllowedCorrelation: number;
  signalLength: number;
  reason: string;
  logReason: string;
}

export const MAX_EXPOSURE_CORRELATION = 0.6;

/**
 * Check if the rPPG signal is correlated with camera exposure changes
 * High correlation indicates the "pulse" is actually auto-exposure oscillation
 */
export function checkExposureCorrelationGate(
  rppgSignal: number[],
  exposureSignal: number[],
  maxCorrelation: number = MAX_EXPOSURE_CORRELATION
): ExposureCorrelationGateResult {
  // Validate inputs
  if (!exposureSignal || exposureSignal.length === 0) {
    return {
      passed: true, // Skip if no exposure signal available
      correlation: 0,
      maxAllowedCorrelation: maxCorrelation,
      signalLength: 0,
      reason: 'no_exposure_signal_skipping_check',
      logReason: 'exposure_correlation_skipped'
    };
  }
  
  // Align signal lengths
  const minLength = Math.min(rppgSignal.length, exposureSignal.length);
  
  if (minLength < 30) {
    return {
      passed: true, // Skip if signals too short
      correlation: 0,
      maxAllowedCorrelation: maxCorrelation,
      signalLength: minLength,
      reason: 'signals_too_short_for_correlation',
      logReason: 'exposure_correlation_skipped'
    };
  }
  
  // Trim signals to same length
  const rppg = rppgSignal.slice(0, minLength);
  const exposure = exposureSignal.slice(0, minLength);
  
  // Calculate Pearson correlation coefficient
  const correlation = calculatePearsonCorrelation(rppg, exposure);
  
  // Use absolute correlation (negative correlation is also problematic)
  const absCorrelation = Math.abs(correlation);
  const passed = absCorrelation <= maxCorrelation;
  
  let reason: string;
  if (passed) {
    reason = `exposure_uncorrelated_r_${absCorrelation.toFixed(2)}_<=_${maxCorrelation}`;
  } else {
    reason = `exposure_correlated_r_${absCorrelation.toFixed(2)}_>_${maxCorrelation}`;
  }
  
  if (!passed) {
    console.log(`🚫 [EXPOSURE_CORRELATION_GATE] |r|=${absCorrelation.toFixed(2)} > ${maxCorrelation} - exposure oscillation detected`);
  } else {
    console.log(`✅ [EXPOSURE_CORRELATION_GATE] |r|=${absCorrelation.toFixed(2)} <= ${maxCorrelation} - signal independent of exposure`);
  }
  
  return {
    passed,
    correlation: absCorrelation,
    maxAllowedCorrelation: maxCorrelation,
    signalLength: minLength,
    reason,
    logReason: passed ? 'exposure_correlation_clear' : 'exposure_correlated_signal'
  };
}

/**
 * Calculate Pearson correlation coefficient between two signals
 */
function calculatePearsonCorrelation(x: number[], y: number[]): number {
  const n = Math.min(x.length, y.length);
  if (n === 0) return 0;
  
  // Calculate means
  let sumX = 0, sumY = 0;
  for (let i = 0; i < n; i++) {
    sumX += x[i];
    sumY += y[i];
  }
  const meanX = sumX / n;
  const meanY = sumY / n;
  
  // Calculate correlation components
  let numerator = 0;
  let denomX = 0;
  let denomY = 0;
  
  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    numerator += dx * dy;
    denomX += dx * dx;
    denomY += dy * dy;
  }
  
  const denominator = Math.sqrt(denomX * denomY);
  
  if (denominator === 0) return 0;
  
  return numerator / denominator;
}
