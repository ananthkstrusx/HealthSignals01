/**
 * Smoothing Governors for HR, RR, SpO₂
 * 
 * SYSTEM LAW: Smoothing is permitted only to reduce noise prior to or 
 * between valid measurements. Smoothing must never convert an invalid, 
 * inconsistent, or implausible reading into a displayed value.
 * 
 * These governors only reduce noise and cannot override consistency, 
 * baseline, or plausibility gates.
 * 
 * @version 1.0.0
 */

// ================== TYPES ==================

export type SmoothingStage = 
  | 'signal_preprocessing'
  | 'frequency_analysis'
  | 'post_estimation';

export type SmoothingParameter = 'HR' | 'RR' | 'SPO2';

export type SmoothingMethod = 
  // HR Signal
  | 'band_pass_filter'
  | 'short_window_moving_average'
  | 'roi_pixel_averaging'
  // HR Frequency
  | 'welch_psd_averaging'
  | 'overlapping_stft_windows'
  | 'median_psd_across_windows'
  // HR/RR/SpO2 Post-estimation
  | 'median_of_last_n_scans'
  // RR Signal
  | 'low_pass_filter'
  | 'roi_temporal_smoothing'
  | 'long_window_stft'
  | 'psd_averaging'
  // SpO2 Signal
  | 'ac_dc_ratio_temporal_smoothing'
  | 'channel_denoising';

export interface SmoothingContext {
  parameter: SmoothingParameter;
  stage: SmoothingStage;
  // Preconditions
  baselineStatus: 'VALID' | 'INVALID' | 'STALE' | 'NONE';
  userState: 'RESTING' | 'ACTIVE' | 'SPEAKING' | 'COUGHING' | 'UNKNOWN';
  consistencyPassed: boolean;
  postureUnchanged: boolean;
  perfusionIndexStable: boolean;
  // Forbidden zone indicators
  motionDetected: boolean;
  stateChanged: boolean;
  lightingChanged: boolean;
  calibrationBoundary: boolean;
  rhythmChanged: boolean;
  largeDeviationDetected: boolean;
  // Scan history
  validScanHistory: number[];
}

export interface SmoothingGovernorResult {
  allowed: boolean;
  method: SmoothingMethod | null;
  reason: string;
  logReason: string;
  suppressValue: boolean;
  constraints: string[];
}

// ================== GOVERNOR DEFINITIONS ==================

interface GovernorRule {
  id: string;
  parameter: SmoothingParameter;
  stage: SmoothingStage;
  allowedMethods: SmoothingMethod[];
  preconditions?: Partial<SmoothingContext>;
  constraints: string[];
  forbidden?: string[];
  maxScans?: number;
  logReason: string;
}

const GOVERNOR_RULES: GovernorRule[] = [
  // ============ HR GOVERNORS ============
  {
    id: 'spectrasense.hr.signal_smoothing',
    parameter: 'HR',
    stage: 'signal_preprocessing',
    allowedMethods: ['band_pass_filter', 'short_window_moving_average', 'roi_pixel_averaging'],
    constraints: ['preserve_pulse_morphology'],
    logReason: 'hr_signal_smoothed',
  },
  {
    id: 'spectrasense.hr.time_frequency_smoothing',
    parameter: 'HR',
    stage: 'frequency_analysis',
    allowedMethods: ['welch_psd_averaging', 'overlapping_stft_windows', 'median_psd_across_windows'],
    constraints: ['smoothing_before_peak_selection_only'],
    forbidden: ['post_selection_smoothing'],
    logReason: 'hr_time_frequency_smoothed',
  },
  {
    id: 'spectrasense.hr.short_window_smoothing',
    parameter: 'HR',
    stage: 'post_estimation',
    allowedMethods: ['median_of_last_n_scans'],
    preconditions: {
      baselineStatus: 'VALID',
      userState: 'RESTING',
      consistencyPassed: true,
    },
    constraints: ['all_scans_must_be_valid', 'must_not_cross_baseline_deviation'],
    maxScans: 3,
    logReason: 'hr_short_window_smoothed',
  },
  
  // ============ RR GOVERNORS ============
  {
    id: 'spectrasense.rr.signal_smoothing',
    parameter: 'RR',
    stage: 'signal_preprocessing',
    allowedMethods: ['low_pass_filter', 'roi_temporal_smoothing'],
    constraints: ['preserve_respiratory_waveform'],
    logReason: 'rr_signal_smoothed',
  },
  {
    id: 'spectrasense.rr.time_frequency_smoothing',
    parameter: 'RR',
    stage: 'frequency_analysis',
    allowedMethods: ['long_window_stft', 'psd_averaging'],
    constraints: ['smoothing_before_peak_selection_only'],
    logReason: 'rr_time_frequency_smoothed',
  },
  {
    id: 'spectrasense.rr.short_window_smoothing',
    parameter: 'RR',
    stage: 'post_estimation',
    allowedMethods: ['median_of_last_n_scans'],
    preconditions: {
      consistencyPassed: true,
      postureUnchanged: true,
    },
    constraints: ['no_smoothing_across_respiration_change'],
    maxScans: 3,
    logReason: 'rr_short_window_smoothed',
  },
  
  // ============ SPO2 GOVERNORS ============
  {
    id: 'spectrasense.spo2.signal_smoothing',
    parameter: 'SPO2',
    stage: 'signal_preprocessing',
    allowedMethods: ['ac_dc_ratio_temporal_smoothing', 'channel_denoising'],
    constraints: ['preserve_ratio_integrity'],
    logReason: 'spo2_signal_smoothed',
  },
  {
    id: 'spectrasense.spo2.short_window_smoothing',
    parameter: 'SPO2',
    stage: 'post_estimation',
    allowedMethods: ['median_of_last_n_scans'],
    preconditions: {
      perfusionIndexStable: true,
      consistencyPassed: true,
    },
    constraints: ['no_smoothing_across_perfusion_drop'],
    maxScans: 2, // More restrictive for SpO2
    logReason: 'spo2_short_window_smoothed',
  },
];

// ================== FORBIDDEN ZONES ==================

interface ForbiddenZone {
  id: string;
  parameter: SmoothingParameter;
  conditions: (ctx: SmoothingContext) => boolean;
  logReason: string;
  description: string;
}

const FORBIDDEN_ZONES: ForbiddenZone[] = [
  // HR Forbidden
  {
    id: 'spectrasense.hr.smoothing_forbidden',
    parameter: 'HR',
    conditions: (ctx) => (
      !ctx.consistencyPassed ||
      ctx.motionDetected ||
      ctx.stateChanged ||
      ctx.largeDeviationDetected
    ),
    logReason: 'hr_smoothing_blocked',
    description: 'HR smoothing blocked: consistency failure, motion, state change, or large deviation',
  },
  // RR Forbidden
  {
    id: 'spectrasense.rr.smoothing_forbidden',
    parameter: 'RR',
    conditions: (ctx) => (
      ctx.userState === 'SPEAKING' ||
      ctx.userState === 'COUGHING' ||
      ctx.rhythmChanged
    ),
    logReason: 'rr_smoothing_blocked',
    description: 'RR smoothing blocked: talking, coughing, or rhythm change',
  },
  // SpO2 Forbidden
  {
    id: 'spectrasense.spo2.smoothing_forbidden',
    parameter: 'SPO2',
    conditions: (ctx) => (
      ctx.lightingChanged ||
      ctx.calibrationBoundary ||
      ctx.largeDeviationDetected
    ),
    logReason: 'spo2_smoothing_blocked',
    description: 'SpO2 smoothing blocked: lighting change, calibration boundary, or implausible values',
  },
];

// ================== DEVIATION THRESHOLDS ==================

const LARGE_DEVIATION_THRESHOLDS: Record<SmoothingParameter, number> = {
  HR: 20, // 20 bpm is considered large deviation
  RR: 5,  // 5 breaths/min is considered large deviation
  SPO2: 3, // 3% is considered large deviation for SpO2
};

/**
 * Check if a value represents a large deviation from the baseline/recent history
 */
export function isLargeDeviation(
  parameter: SmoothingParameter,
  currentValue: number,
  referenceValue: number
): boolean {
  const threshold = LARGE_DEVIATION_THRESHOLDS[parameter];
  return Math.abs(currentValue - referenceValue) > threshold;
}

// ================== CORE FUNCTIONS ==================

export function checkForbiddenZones(ctx: SmoothingContext): ForbiddenZone | null {
  for (const zone of FORBIDDEN_ZONES) {
    if (zone.parameter === ctx.parameter && zone.conditions(ctx)) {
      console.warn(`🚫 [SmoothingGovernor] ${zone.id}: ${zone.description}`);
      return zone;
    }
  }
  return null;
}

export function checkPreconditions(
  rule: GovernorRule,
  ctx: SmoothingContext
): { passed: boolean; failedConditions: string[] } {
  if (!rule.preconditions) return { passed: true, failedConditions: [] };
  
  const failedConditions: string[] = [];
  
  for (const [key, required] of Object.entries(rule.preconditions)) {
    const actual = ctx[key as keyof SmoothingContext];
    if (actual !== required) {
      failedConditions.push(`${key}: expected ${required}, got ${actual}`);
    }
  }
  
  return {
    passed: failedConditions.length === 0,
    failedConditions,
  };
}

export function evaluateSmoothingGovernor(
  ctx: SmoothingContext,
  requestedMethod: SmoothingMethod
): SmoothingGovernorResult {
  // Step 1: Check forbidden zones first (these always win)
  const forbiddenZone = checkForbiddenZones(ctx);
  if (forbiddenZone) {
    return {
      allowed: false,
      method: null,
      reason: forbiddenZone.description,
      logReason: forbiddenZone.logReason,
      suppressValue: true,
      constraints: [],
    };
  }
  
  // Step 2: Find applicable rule for this parameter + stage
  const applicableRule = GOVERNOR_RULES.find(
    rule => rule.parameter === ctx.parameter && rule.stage === ctx.stage
  );
  
  if (!applicableRule) {
    return {
      allowed: false,
      method: null,
      reason: `No smoothing rule defined for ${ctx.parameter} at ${ctx.stage}`,
      logReason: 'no_rule_defined',
      suppressValue: false,
      constraints: [],
    };
  }
  
  // Step 3: Check if requested method is allowed
  if (!applicableRule.allowedMethods.includes(requestedMethod)) {
    return {
      allowed: false,
      method: null,
      reason: `Method ${requestedMethod} not allowed for ${ctx.parameter} at ${ctx.stage}`,
      logReason: 'method_not_allowed',
      suppressValue: false,
      constraints: [],
    };
  }
  
  // Step 4: Check preconditions (for post-estimation stage)
  const preconditionCheck = checkPreconditions(applicableRule, ctx);
  if (!preconditionCheck.passed) {
    console.warn(`⚠️ [SmoothingGovernor] ${applicableRule.id}: Preconditions failed: ${preconditionCheck.failedConditions.join(', ')}`);
    return {
      allowed: false,
      method: null,
      reason: `Preconditions failed: ${preconditionCheck.failedConditions.join(', ')}`,
      logReason: 'precondition_failed',
      suppressValue: true,
      constraints: applicableRule.constraints,
    };
  }
  
  // Step 5: All checks passed
  console.log(`✅ [SmoothingGovernor] ${applicableRule.id}: ${applicableRule.logReason}`);
  return {
    allowed: true,
    method: requestedMethod,
    reason: 'Smoothing allowed',
    logReason: applicableRule.logReason,
    suppressValue: false,
    constraints: applicableRule.constraints,
  };
}

/**
 * Get the maximum number of scans allowed for smoothing a parameter
 */
export function getMaxScansForParameter(
  parameter: SmoothingParameter,
  stage: SmoothingStage = 'post_estimation'
): number {
  const rule = GOVERNOR_RULES.find(
    r => r.parameter === parameter && r.stage === stage
  );
  return rule?.maxScans ?? 3;
}

// ================== SMOOTHING EXECUTORS ==================

export function applyMedianSmoothing(
  values: number[],
  maxScans: number
): number | null {
  const validValues = values.slice(-maxScans).filter(v => v !== null && !isNaN(v));
  if (validValues.length === 0) return null;
  
  const sorted = [...validValues].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0
    ? sorted[mid]
    : (sorted[mid - 1] + sorted[mid]) / 2;
}

export function executeGovernedSmoothing(
  ctx: SmoothingContext,
  currentValue: number | null,
  requestedMethod: SmoothingMethod = 'median_of_last_n_scans'
): {
  value: number | null;
  smoothed: boolean;
  result: SmoothingGovernorResult;
} {
  // If no current value, nothing to smooth
  if (currentValue === null) {
    return {
      value: null,
      smoothed: false,
      result: {
        allowed: false,
        method: null,
        reason: 'No current value to smooth',
        logReason: 'no_value',
        suppressValue: false,
        constraints: [],
      },
    };
  }

  // Evaluate if smoothing is allowed
  const result = evaluateSmoothingGovernor(ctx, requestedMethod);
  
  if (!result.allowed) {
    return {
      value: result.suppressValue ? null : currentValue,
      smoothed: false,
      result,
    };
  }
  
  // Apply smoothing based on method
  if (requestedMethod === 'median_of_last_n_scans') {
    const rule = GOVERNOR_RULES.find(
      r => r.parameter === ctx.parameter && r.stage === ctx.stage
    );
    const maxScans = rule?.maxScans ?? 3;
    
    const allValues = [...ctx.validScanHistory, currentValue].filter(
      (v): v is number => v !== null && !isNaN(v)
    );
    
    const smoothedValue = applyMedianSmoothing(allValues, maxScans);
    
    return {
      value: smoothedValue,
      smoothed: true,
      result,
    };
  }
  
  // For signal/frequency stage methods, return current value
  // (actual smoothing happens in signal processing pipeline)
  return {
    value: currentValue,
    smoothed: true,
    result,
  };
}

/**
 * Create a default smoothing context with safe defaults
 */
export function createDefaultSmoothingContext(
  parameter: SmoothingParameter,
  stage: SmoothingStage = 'post_estimation'
): SmoothingContext {
  return {
    parameter,
    stage,
    baselineStatus: 'NONE',
    userState: 'UNKNOWN',
    consistencyPassed: true,
    postureUnchanged: true,
    perfusionIndexStable: true,
    motionDetected: false,
    stateChanged: false,
    lightingChanged: false,
    calibrationBoundary: false,
    rhythmChanged: false,
    largeDeviationDetected: false,
    validScanHistory: [],
  };
}

// ================== SYSTEM LAW ==================

export const SMOOTHING_SYSTEM_LAW = `
Smoothing is permitted only to reduce noise prior to or between valid
measurements. Smoothing must never convert an invalid, inconsistent,
or implausible reading into a displayed value.
`;

export const SMOOTHING_GOVERNOR_VERSION = '1.0.0';

// ================== EXPORTS FOR TESTING ==================

export { GOVERNOR_RULES, FORBIDDEN_ZONES, LARGE_DEVIATION_THRESHOLDS };
