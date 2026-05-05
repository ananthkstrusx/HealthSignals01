/**
 * PPG Signal Quality Index (SQI) Gate
 * AUTHORITATIVE validation for PPG signal quality before ANY vital computation
 * 
 * RULES (per VitalFusion AI specification):
 * PPG_SQI is VALID only if ALL are true:
 * - SNR ≥ 10 dB
 * - Motion index ≤ threshold (0.3)
 * - Peak regularity CV ≤ 0.2
 * - At least 30 consecutive clean pulses
 * - AC component > noise floor
 * 
 * IF PPG_SQI == INVALID:
 *   HR = NULL, HRV = NULL, SpO₂ = NULL, STOP
 */

export interface PPGSQIInput {
  rppgWaveform: number[];
  fps: number;
  motionIndex: number;
  signalDurationSeconds: number;
  rrIntervalsMs?: number[];
  acComponent?: number;
  noiseFloor?: number;
}

export interface PPGSQIResult {
  isValid: boolean;
  snrDb: number;                    // Must be ≥ 10 dB
  motionIndex: number;              // Must be ≤ 0.3
  peakRegularityCV: number;         // Must be ≤ 0.2
  consecutiveCleanPulses: number;   // Must be ≥ 30
  acVsNoiseFloor: {
    acComponent: number;
    noiseFloor: number;
    passed: boolean;
  };
  failureReasons: string[];
}

// SQI Thresholds (per specification)
const SQI_THRESHOLDS = {
  SNR_MIN_DB: 10,
  MOTION_MAX: 0.3,
  PEAK_REGULARITY_CV_MAX: 0.2,
  CONSECUTIVE_CLEAN_PULSES_MIN: 30,
  AC_NOISE_RATIO_MIN: 1.5,
} as const;

/**
 * Validate PPG Signal Quality Index
 * ALL criteria must pass for SQI to be valid
 */
export function validatePPGSQI(input: PPGSQIInput): PPGSQIResult {
  const failureReasons: string[] = [];
  
  // 1. Calculate SNR in dB
  const snrDb = computeSNRdB(input.rppgWaveform, input.fps);
  if (snrDb < SQI_THRESHOLDS.SNR_MIN_DB) {
    failureReasons.push(`SNR ${snrDb.toFixed(1)} dB < ${SQI_THRESHOLDS.SNR_MIN_DB} dB threshold`);
  }
  
  // 2. Motion index validation
  const motionIndex = input.motionIndex;
  if (motionIndex > SQI_THRESHOLDS.MOTION_MAX) {
    failureReasons.push(`Motion index ${motionIndex.toFixed(2)} > ${SQI_THRESHOLDS.MOTION_MAX} threshold`);
  }
  
  // 3. Peak regularity coefficient of variation
  const peakRegularityCV = calculatePeakRegularityCV(input.rppgWaveform, input.fps);
  if (peakRegularityCV > SQI_THRESHOLDS.PEAK_REGULARITY_CV_MAX) {
    failureReasons.push(`Peak regularity CV ${peakRegularityCV.toFixed(2)} > ${SQI_THRESHOLDS.PEAK_REGULARITY_CV_MAX} threshold`);
  }
  
  // 4. Consecutive clean pulses count
  const consecutiveCleanPulses = countConsecutiveCleanPulses(input.rppgWaveform, input.fps);
  if (consecutiveCleanPulses < SQI_THRESHOLDS.CONSECUTIVE_CLEAN_PULSES_MIN) {
    failureReasons.push(`Only ${consecutiveCleanPulses} consecutive clean pulses < ${SQI_THRESHOLDS.CONSECUTIVE_CLEAN_PULSES_MIN} required`);
  }
  
  // 5. AC component vs noise floor
  const acNoiseResult = validateACAboveNoiseFloor(
    input.acComponent ?? calculateACComponent(input.rppgWaveform),
    input.noiseFloor ?? estimateNoiseFloor(input.rppgWaveform)
  );
  if (!acNoiseResult.passed) {
    failureReasons.push(`AC component ${acNoiseResult.acComponent.toFixed(3)} not sufficiently above noise floor ${acNoiseResult.noiseFloor.toFixed(3)}`);
  }
  
  const isValid = failureReasons.length === 0;
  
  if (!isValid) {
    console.warn(`🚨 PPG SQI INVALID: ${failureReasons.join('; ')}`);
  } else {
    console.log('✅ PPG SQI VALID: All criteria passed');
  }
  
  return {
    isValid,
    snrDb,
    motionIndex,
    peakRegularityCV,
    consecutiveCleanPulses,
    acVsNoiseFloor: acNoiseResult,
    failureReasons,
  };
}

/**
 * Compute Signal-to-Noise Ratio in decibels using FFT
 */
export function computeSNRdB(waveform: number[], fps: number): number {
  if (waveform.length < 30) return 0;
  
  // Simple FFT-based SNR estimation
  const n = waveform.length;
  const mean = waveform.reduce((a, b) => a + b, 0) / n;
  const detrended = waveform.map(v => v - mean);
  
  // Calculate signal power (variance in physiological frequency band: 0.7-4 Hz = 42-240 bpm)
  const minFreq = 0.7;
  const maxFreq = 4.0;
  const minBin = Math.floor(minFreq * n / fps);
  const maxBin = Math.ceil(maxFreq * n / fps);
  
  // Simple power spectrum estimation
  let signalPower = 0;
  let noisePower = 0;
  
  for (let k = 1; k < n / 2; k++) {
    let realPart = 0;
    let imagPart = 0;
    for (let t = 0; t < n; t++) {
      const angle = -2 * Math.PI * k * t / n;
      realPart += detrended[t] * Math.cos(angle);
      imagPart += detrended[t] * Math.sin(angle);
    }
    const power = (realPart * realPart + imagPart * imagPart) / (n * n);
    
    if (k >= minBin && k <= maxBin) {
      signalPower += power;
    } else {
      noisePower += power;
    }
  }
  
  noisePower = Math.max(noisePower, 1e-10); // Prevent division by zero
  const snrLinear = signalPower / noisePower;
  const snrDb = 10 * Math.log10(snrLinear);
  
  return Math.max(0, snrDb);
}

/**
 * Calculate peak-to-peak interval coefficient of variation
 * CV = std(intervals) / mean(intervals)
 * Lower CV = more regular rhythm = better quality
 */
export function calculatePeakRegularityCV(waveform: number[], fps: number): number {
  if (waveform.length < 60) return 1.0; // Bad quality if insufficient data
  
  // Find peaks
  const peaks = detectPeaks(waveform);
  if (peaks.length < 3) return 1.0;
  
  // Calculate peak-to-peak intervals
  const intervals: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    intervals.push(peaks[i] - peaks[i - 1]);
  }
  
  if (intervals.length < 2) return 1.0;
  
  const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
  if (mean === 0) return 1.0;
  
  const variance = intervals.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / intervals.length;
  const std = Math.sqrt(variance);
  
  return std / mean;
}

/**
 * Count consecutive clean pulses meeting quality thresholds
 */
export function countConsecutiveCleanPulses(waveform: number[], fps: number): number {
  if (waveform.length < 30) return 0;
  
  const peaks = detectPeaks(waveform);
  if (peaks.length < 2) return 0;
  
  // Calculate intervals and expected range (40-180 bpm = 0.33-1.5 seconds)
  const minInterval = fps * 0.33; // 180 bpm
  const maxInterval = fps * 1.5;  // 40 bpm
  
  let maxConsecutive = 0;
  let currentConsecutive = 0;
  
  for (let i = 1; i < peaks.length; i++) {
    const interval = peaks[i] - peaks[i - 1];
    
    // Check if interval is physiologically plausible
    if (interval >= minInterval && interval <= maxInterval) {
      currentConsecutive++;
      maxConsecutive = Math.max(maxConsecutive, currentConsecutive);
    } else {
      currentConsecutive = 0;
    }
  }
  
  return maxConsecutive + 1; // Include the first pulse
}

/**
 * Validate AC component is above noise floor
 */
export function validateACAboveNoiseFloor(
  acComponent: number,
  noiseFloor: number
): { acComponent: number; noiseFloor: number; passed: boolean } {
  const ratio = noiseFloor > 0 ? acComponent / noiseFloor : 0;
  const passed = ratio >= SQI_THRESHOLDS.AC_NOISE_RATIO_MIN;
  
  return {
    acComponent,
    noiseFloor,
    passed,
  };
}

/**
 * Calculate AC component from waveform
 */
function calculateACComponent(waveform: number[]): number {
  if (waveform.length < 10) return 0;
  
  const max = Math.max(...waveform);
  const min = Math.min(...waveform);
  return (max - min) / 2;
}

/**
 * Estimate noise floor using high-frequency content
 */
function estimateNoiseFloor(waveform: number[]): number {
  if (waveform.length < 10) return 1;
  
  // Use first derivative variance as noise proxy
  const diffs: number[] = [];
  for (let i = 1; i < waveform.length; i++) {
    diffs.push(Math.abs(waveform[i] - waveform[i - 1]));
  }
  
  const meanDiff = diffs.reduce((a, b) => a + b, 0) / diffs.length;
  return meanDiff;
}

/**
 * Simple peak detection for waveform analysis
 */
function detectPeaks(waveform: number[]): number[] {
  const peaks: number[] = [];
  const windowSize = 5;
  
  for (let i = windowSize; i < waveform.length - windowSize; i++) {
    const window = waveform.slice(i - windowSize, i + windowSize + 1);
    const maxInWindow = Math.max(...window);
    const currentValue = waveform[i];
    
    if (currentValue === maxInWindow && currentValue > window[0] && currentValue > window[window.length - 1]) {
      // Ensure minimum distance between peaks (avoid detecting same peak twice)
      if (peaks.length === 0 || i - peaks[peaks.length - 1] > windowSize * 2) {
        peaks.push(i);
      }
    }
  }
  
  return peaks;
}

/**
 * Get SQI thresholds for external reference
 */
export function getSQIThresholds() {
  return { ...SQI_THRESHOLDS };
}
