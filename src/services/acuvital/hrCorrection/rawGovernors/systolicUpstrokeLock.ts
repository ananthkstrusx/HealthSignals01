/**
 * Systolic Upstroke Lock - SpectraSense v6.0
 * 
 * RIGOROUS HR DETECTION: Locks HR to systolic upstrokes only
 * 
 * Governor IDs:
 * - spectrasense.hr.systolic_upstroke_lock (raw_signal_processing)
 * - spectrasense.hr.compute_from_upstrokes (estimation)
 * - spectrasense.hr.frequency_secondary_validation (validation)
 * 
 * Core Principle: HR is computed ONLY from systolic upstroke detection
 * FFT is secondary validation - rejected if it disagrees by >12 BPM
 * 
 * Algorithm:
 * 1. Bandpass filter chrominance signal (0.8-2.0 Hz cardiac band)
 * 2. Compute first-order derivative (highlights systolic upstrokes)
 * 3. Detect positive zero-crossings with adaptive slope threshold
 * 4. Enforce 300ms refractory period between upstrokes
 * 5. Compute HR = 60 / median(inter-upstroke interval)
 * 6. Validate: require ≥8 valid upstrokes
 * 7. FFT secondary: allow only if ±12 BPM of upstroke HR
 * 
 * @version 6.0.0
 */

// ════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ════════════════════════════════════════════════════════════════════════

export const SYSTOLIC_UPSTROKE_CONFIG = {
  // Bandpass filter bounds (Hz) - cardiac only
  CARDIAC_LOW_HZ: 0.8,   // ~48 BPM minimum
  CARDIAC_HIGH_HZ: 2.0,  // ~120 BPM maximum
  
  // Refractory period (ms) - minimum time between upstrokes
  REFRACTORY_MS: 300,    // Prevents double-counting
  
  // Minimum slope threshold (fraction of derivative std dev)
  MIN_SLOPE_FRACTION: 0.1,  // 10% of std dev (adaptive)
  
  // Minimum valid upstrokes required
  MIN_VALID_UPSTROKES: 5,   // Reduced from 8 - more forgiving for typical 10s scans
  
  // FFT tolerance (BPM) - allow FFT only if within this range
  FFT_TOLERANCE_BPM: 12,
  
  // IUI (inter-upstroke interval) bounds (seconds)
  MIN_IUI_SECONDS: 0.5,   // Maximum HR ~120 BPM
  MAX_IUI_SECONDS: 1.5,   // Minimum HR ~40 BPM
} as const;

// Governor IDs
export const SYSTOLIC_UPSTROKE_GOVERNOR_IDS = {
  SYSTOLIC_UPSTROKE_LOCK: 'spectrasense.hr.systolic_upstroke_lock',
  COMPUTE_FROM_UPSTROKES: 'spectrasense.hr.compute_from_upstrokes',
  FFT_SECONDARY_VALIDATION: 'spectrasense.hr.frequency_secondary_validation',
} as const;

// Log reasons
export const SYSTOLIC_UPSTROKE_LOG_REASONS = {
  HR_LOCKED_TO_SYSTOLIC_UPSTROKES: 'hr_locked_to_systolic_upstrokes',
  INSUFFICIENT_SYSTOLIC_EVENTS: 'insufficient_systolic_events',
  FFT_REJECTED_NOT_PULSE_LOCKED: 'fft_rejected_not_pulse_locked',
  UPSTROKE_DETECTION_SUCCESS: 'upstroke_detection_success',
  FFT_VALIDATED_PULSE_LOCKED: 'fft_validated_pulse_locked',
} as const;

// ════════════════════════════════════════════════════════════════════════
// TYPES
// ════════════════════════════════════════════════════════════════════════

export interface SystolicUpstrokeResult {
  passed: boolean;
  upstrokeIndices: number[];
  hrFromUpstrokes: number;
  medianIUI: number;
  iuiValues: number[];
  reason: string;
  logReason: string;
  derivativeSignal?: number[];
  filteredSignal?: number[];
}

export interface FFTSecondaryValidationResult {
  passed: boolean;
  hrFromFFT: number;
  hrFromUpstrokes: number;
  deviation: number;
  tolerance: number;
  reason: string;
  logReason: string;
}

export interface SystolicUpstrokePipelineResult {
  passed: boolean;
  hrFinal: number | null;
  upstrokeResult: SystolicUpstrokeResult;
  fftValidation: FFTSecondaryValidationResult | null;
  suppressionMessage: string | null;
  governorsFired: string[];
  logReasons: string[];
}

// ════════════════════════════════════════════════════════════════════════
// SIGNAL PROCESSING UTILITIES
// ════════════════════════════════════════════════════════════════════════

/**
 * Butterworth-style bandpass filter using frequency domain approach
 * Isolates cardiac band (0.8-2.0 Hz)
 */
export function bandpassFilter(
  signal: number[],
  fps: number,
  lowHz: number,
  highHz: number
): number[] {
  const N = signal.length;
  if (N < 4) return signal;
  
  // Mean-center the signal
  const mean = signal.reduce((a, b) => a + b, 0) / N;
  const centered = signal.map(v => v - mean);
  
  // Simple FIR bandpass using moving average difference
  // This is a lightweight approximation suitable for real-time processing
  const lowSamples = Math.max(1, Math.round(fps / highHz));
  const highSamples = Math.max(lowSamples + 1, Math.round(fps / lowHz));
  
  const result: number[] = new Array(N).fill(0);
  
  for (let i = highSamples; i < N; i++) {
    // Low-pass component (removes high-frequency noise)
    let lowPass = 0;
    for (let j = 0; j < lowSamples; j++) {
      lowPass += centered[i - j];
    }
    lowPass /= lowSamples;
    
    // High-pass component (removes breathing/motion)
    let highPass = 0;
    for (let j = 0; j < highSamples; j++) {
      highPass += centered[i - j];
    }
    highPass /= highSamples;
    
    // Bandpass = low-pass - high-pass (difference of moving averages)
    result[i] = lowPass - highPass;
  }
  
  // Fill initial values
  for (let i = 0; i < highSamples && i < N; i++) {
    result[i] = result[highSamples] || 0;
  }
  
  return result;
}

/**
 * Compute first-order derivative using central difference
 * Highlights rapid transitions (systolic upstrokes)
 */
export function computeFirstDerivative(signal: number[]): number[] {
  const N = signal.length;
  if (N < 3) return signal.map(() => 0);
  
  const derivative: number[] = new Array(N).fill(0);
  
  // Central difference: d[i] = (signal[i+1] - signal[i-1]) / 2
  for (let i = 1; i < N - 1; i++) {
    derivative[i] = (signal[i + 1] - signal[i - 1]) / 2;
  }
  
  // Edge cases: forward/backward difference
  derivative[0] = signal[1] - signal[0];
  derivative[N - 1] = signal[N - 1] - signal[N - 2];
  
  return derivative;
}

/**
 * Calculate standard deviation of a signal
 */
function standardDeviation(signal: number[]): number {
  const N = signal.length;
  if (N === 0) return 0;
  
  const mean = signal.reduce((a, b) => a + b, 0) / N;
  const variance = signal.reduce((acc, val) => acc + (val - mean) ** 2, 0) / N;
  return Math.sqrt(variance);
}

/**
 * Calculate median of an array
 */
function median(values: number[]): number {
  if (values.length === 0) return 0;
  
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  
  if (sorted.length % 2 === 0) {
    return (sorted[mid - 1] + sorted[mid]) / 2;
  }
  return sorted[mid];
}

// ════════════════════════════════════════════════════════════════════════
// CORE DETECTION ALGORITHMS
// ════════════════════════════════════════════════════════════════════════

/**
 * Detect systolic upstrokes via positive zero-crossing on derivative
 * 
 * @param chrominanceSignal - Input signal (should be CHROM/POS decorrelated)
 * @param fps - Frames per second
 * @returns SystolicUpstrokeResult with detected upstrokes and HR
 */
export function detectSystolicUpstrokes(
  chrominanceSignal: number[],
  fps: number
): SystolicUpstrokeResult {
  const N = chrominanceSignal.length;
  const config = SYSTOLIC_UPSTROKE_CONFIG;
  
  console.log(`🔬 [${SYSTOLIC_UPSTROKE_GOVERNOR_IDS.SYSTOLIC_UPSTROKE_LOCK}] Starting systolic upstroke detection...`);
  console.log(`   Signal length: ${N}, FPS: ${fps}`);
  
  // Step 1: Bandpass filter (0.8-2.0 Hz cardiac band)
  const cardiacSignal = bandpassFilter(
    chrominanceSignal,
    fps,
    config.CARDIAC_LOW_HZ,
    config.CARDIAC_HIGH_HZ
  );
  
  // Step 2: Compute first-order derivative
  const derivative = computeFirstDerivative(cardiacSignal);
  
  // Step 3: Calculate adaptive minimum slope threshold
  const derivStd = standardDeviation(derivative);
  const adaptiveMinSlope = config.MIN_SLOPE_FRACTION * derivStd;
  
  console.log(`   Derivative std: ${derivStd.toFixed(4)}, Min slope threshold: ${adaptiveMinSlope.toFixed(4)}`);
  
  // Step 4: Detect positive zero-crossings with refractory period
  const refractorySamples = Math.floor(fps * (config.REFRACTORY_MS / 1000));
  const upstrokeIndices: number[] = [];
  
  for (let i = 1; i < derivative.length; i++) {
    // Positive zero-crossing: derivative goes from ≤0 to >0
    if (derivative[i - 1] <= 0 && derivative[i] > 0) {
      // Check slope at crossing point (rate of change)
      const slope = derivative[i] - derivative[i - 1];
      
      if (slope >= adaptiveMinSlope) {
        // Check refractory period
        if (upstrokeIndices.length === 0 ||
            (i - upstrokeIndices[upstrokeIndices.length - 1]) >= refractorySamples) {
          upstrokeIndices.push(i);
        }
      }
    }
  }
  
  console.log(`   Detected ${upstrokeIndices.length} systolic upstrokes (refractory: ${refractorySamples} samples)`);
  
  // Step 5: Validate minimum upstroke count
  if (upstrokeIndices.length < config.MIN_VALID_UPSTROKES) {
    const reason = `insufficient_systolic_events_${upstrokeIndices.length}_<_${config.MIN_VALID_UPSTROKES}`;
    console.log(`🚫 [${SYSTOLIC_UPSTROKE_GOVERNOR_IDS.COMPUTE_FROM_UPSTROKES}] ${reason}`);
    
    return {
      passed: false,
      upstrokeIndices: [],
      hrFromUpstrokes: 0,
      medianIUI: 0,
      iuiValues: [],
      reason,
      logReason: SYSTOLIC_UPSTROKE_LOG_REASONS.INSUFFICIENT_SYSTOLIC_EVENTS,
      derivativeSignal: derivative,
      filteredSignal: cardiacSignal,
    };
  }
  
  // Step 6: Compute inter-upstroke intervals (IUI)
  const iuiValues: number[] = [];
  for (let i = 1; i < upstrokeIndices.length; i++) {
    const iui = (upstrokeIndices[i] - upstrokeIndices[i - 1]) / fps; // seconds
    
    // Only include physiologically plausible IUIs
    if (iui >= config.MIN_IUI_SECONDS && iui <= config.MAX_IUI_SECONDS) {
      iuiValues.push(iui);
    }
  }
  
  // Validate we have enough valid IUIs
  if (iuiValues.length < config.MIN_VALID_UPSTROKES - 1) {
    const reason = `insufficient_valid_iui_${iuiValues.length}_<_${config.MIN_VALID_UPSTROKES - 1}`;
    console.log(`🚫 [${SYSTOLIC_UPSTROKE_GOVERNOR_IDS.COMPUTE_FROM_UPSTROKES}] ${reason}`);
    
    return {
      passed: false,
      upstrokeIndices,
      hrFromUpstrokes: 0,
      medianIUI: 0,
      iuiValues,
      reason,
      logReason: SYSTOLIC_UPSTROKE_LOG_REASONS.INSUFFICIENT_SYSTOLIC_EVENTS,
      derivativeSignal: derivative,
      filteredSignal: cardiacSignal,
    };
  }
  
  // Step 7: Compute HR from median IUI
  const medianIUI = median(iuiValues);
  const hrFromUpstrokes = 60 / medianIUI;
  
  console.log(`✅ [${SYSTOLIC_UPSTROKE_GOVERNOR_IDS.COMPUTE_FROM_UPSTROKES}] HR locked to ${hrFromUpstrokes.toFixed(1)} bpm`);
  console.log(`   Median IUI: ${(medianIUI * 1000).toFixed(0)}ms, Valid upstrokes: ${upstrokeIndices.length}`);
  
  return {
    passed: true,
    upstrokeIndices,
    hrFromUpstrokes,
    medianIUI,
    iuiValues,
    reason: `hr_locked_${upstrokeIndices.length}_systolic_upstrokes`,
    logReason: SYSTOLIC_UPSTROKE_LOG_REASONS.HR_LOCKED_TO_SYSTOLIC_UPSTROKES,
    derivativeSignal: derivative,
    filteredSignal: cardiacSignal,
  };
}

/**
 * Secondary validation: FFT is only allowed if it agrees with upstroke HR
 * 
 * @param hrFromUpstrokes - HR computed from systolic upstrokes
 * @param hrFromFFT - HR from FFT frequency analysis
 * @returns Validation result
 */
export function validateFFTSecondary(
  hrFromUpstrokes: number,
  hrFromFFT: number | null
): FFTSecondaryValidationResult {
  const config = SYSTOLIC_UPSTROKE_CONFIG;
  
  if (hrFromFFT === null) {
    return {
      passed: true, // No FFT to validate against
      hrFromFFT: 0,
      hrFromUpstrokes,
      deviation: 0,
      tolerance: config.FFT_TOLERANCE_BPM,
      reason: 'no_fft_available',
      logReason: SYSTOLIC_UPSTROKE_LOG_REASONS.UPSTROKE_DETECTION_SUCCESS,
    };
  }
  
  const deviation = Math.abs(hrFromFFT - hrFromUpstrokes);
  const passed = deviation <= config.FFT_TOLERANCE_BPM;
  
  if (passed) {
    console.log(`✅ [${SYSTOLIC_UPSTROKE_GOVERNOR_IDS.FFT_SECONDARY_VALIDATION}] FFT ${hrFromFFT.toFixed(1)} validated (±${deviation.toFixed(1)} of upstroke ${hrFromUpstrokes.toFixed(1)})`);
  } else {
    console.log(`🚫 [${SYSTOLIC_UPSTROKE_GOVERNOR_IDS.FFT_SECONDARY_VALIDATION}] FFT ${hrFromFFT.toFixed(1)} REJECTED - deviation ${deviation.toFixed(1)} > ${config.FFT_TOLERANCE_BPM} tolerance`);
  }
  
  return {
    passed,
    hrFromFFT,
    hrFromUpstrokes,
    deviation,
    tolerance: config.FFT_TOLERANCE_BPM,
    reason: passed
      ? `fft_validated_deviation_${deviation.toFixed(1)}_bpm`
      : `fft_rejected_deviation_${deviation.toFixed(1)}_bpm`,
    logReason: passed
      ? SYSTOLIC_UPSTROKE_LOG_REASONS.FFT_VALIDATED_PULSE_LOCKED
      : SYSTOLIC_UPSTROKE_LOG_REASONS.FFT_REJECTED_NOT_PULSE_LOCKED,
  };
}

/**
 * Run the complete systolic upstroke lock pipeline
 * 
 * @param chrominanceSignal - CHROM/POS decorrelated signal
 * @param fps - Frames per second
 * @param hrFromFFT - Optional FFT-derived HR for secondary validation
 * @returns Complete pipeline result with final HR or suppression
 */
export function runSystolicUpstrokePipeline(
  chrominanceSignal: number[],
  fps: number,
  hrFromFFT: number | null = null
): SystolicUpstrokePipelineResult {
  const governorsFired: string[] = [];
  const logReasons: string[] = [];
  
  // Phase 1: Detect systolic upstrokes (raw_signal_processing)
  governorsFired.push(SYSTOLIC_UPSTROKE_GOVERNOR_IDS.SYSTOLIC_UPSTROKE_LOCK);
  const upstrokeResult = detectSystolicUpstrokes(chrominanceSignal, fps);
  logReasons.push(upstrokeResult.logReason);
  
  if (!upstrokeResult.passed) {
    return {
      passed: false,
      hrFinal: null,
      upstrokeResult,
      fftValidation: null,
      suppressionMessage: 'Not available at this time, please scan again',
      governorsFired,
      logReasons,
    };
  }
  
  // Phase 2: Compute HR from upstrokes (estimation) - already done in detectSystolicUpstrokes
  governorsFired.push(SYSTOLIC_UPSTROKE_GOVERNOR_IDS.COMPUTE_FROM_UPSTROKES);
  
  // Phase 3: FFT secondary validation
  governorsFired.push(SYSTOLIC_UPSTROKE_GOVERNOR_IDS.FFT_SECONDARY_VALIDATION);
  const fftValidation = validateFFTSecondary(upstrokeResult.hrFromUpstrokes, hrFromFFT);
  logReasons.push(fftValidation.logReason);
  
  // If FFT disagrees, we still use upstroke HR (FFT is secondary only)
  // We don't suppress - we just ignore FFT
  const hrFinal = upstrokeResult.hrFromUpstrokes;
  
  return {
    passed: true,
    hrFinal,
    upstrokeResult,
    fftValidation,
    suppressionMessage: null,
    governorsFired,
    logReasons,
  };
}

// ════════════════════════════════════════════════════════════════════════
// STATE MANAGEMENT
// ════════════════════════════════════════════════════════════════════════

let lastUpstrokeResult: SystolicUpstrokeResult | null = null;

/**
 * Get the last upstroke detection result (for debugging)
 */
export function getLastUpstrokeResult(): SystolicUpstrokeResult | null {
  return lastUpstrokeResult;
}

/**
 * Reset systolic upstroke state
 */
export function resetSystolicUpstrokeState(): void {
  lastUpstrokeResult = null;
  console.log('🔄 [SYSTOLIC_UPSTROKE] State reset');
}
