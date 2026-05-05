/**
 * Multi-Signal EMA Smoothing
 * Three-stage exponential moving average smoothing with SQI-adaptive alpha values
 * 
 * TRUTH-ONLY MODE: When enabled, this module bypasses all smoothing
 * and returns raw values without any carry-forward or state.
 * 
 * SMOOTHING GOVERNORS (v1.0.0): When smoothing is enabled, HR/RR/SpO2
 * are subject to spectrasense governor rules that prevent smoothing
 * across consistency failures, motion, or implausible values.
 */

import { VFSQIResult } from './vfSqiEngine';
import {
  type SmoothingContext,
  type SmoothingParameter,
  evaluateSmoothingGovernor,
  createDefaultSmoothingContext,
} from '../governance/smoothingGovernors';

export interface EMAState {
  rppg: Record<string, number>;
  facial: Record<string, number>;
  fused: Record<string, number>;
}

export interface EMAConfig {
  baseAlphaRPPG: number;
  baseAlphaFacial: number;
  baseAlphaFusion: number;
}

// Smoothing context for governed vitals
export interface GovernoredEMAContext {
  userState?: 'RESTING' | 'ACTIVE' | 'SPEAKING' | 'COUGHING' | 'UNKNOWN';
  motionDetected?: boolean;
  lightingChanged?: boolean;
  consistencyPassed?: boolean;
}

const DEFAULT_CONFIG: EMAConfig = {
  baseAlphaRPPG: 0.3,
  baseAlphaFacial: 0.3,
  baseAlphaFusion: 0.4,
};

// TRUTH-ONLY MODE FLAG - Default ON per specification
let truthOnlyModeEnabled = true;

// Store for governor context
let currentGovernorContext: GovernoredEMAContext = {};

/**
 * Enable or disable Truth-Only Mode for EMA smoothing
 * When enabled: No smoothing, no state, no carry-forward
 */
export function setTruthOnlyModeForEMA(enabled: boolean): void {
  truthOnlyModeEnabled = enabled;
  if (enabled) {
    console.log('🔒 TRUTH-ONLY MODE: EMA smoothing DISABLED - each window is stateless');
    resetEMAState();
  } else {
    console.log('⚠️ LEGACY MODE: EMA smoothing ENABLED with governor checks');
  }
}

export function isTruthOnlyModeEnabledForEMA(): boolean {
  return truthOnlyModeEnabled;
}

/**
 * Update the governor context for smoothing decisions
 */
export function updateGovernorContext(ctx: GovernoredEMAContext): void {
  currentGovernorContext = { ...currentGovernorContext, ...ctx };
}

// Global EMA state storage
let emaState: EMAState = {
  rppg: {},
  facial: {},
  fused: {},
};

// Biomarkers that are subject to smoothing governors
const GOVERNED_BIOMARKERS: Record<string, SmoothingParameter> = {
  'heartRate': 'HR',
  'heart_rate': 'HR',
  'hr': 'HR',
  'respirationRate': 'RR',
  'respiration_rate': 'RR',
  'rr': 'RR',
  'respiratory_rate': 'RR',
  'spo2': 'SPO2',
  'SpO2': 'SPO2',
  'oxygen_saturation': 'SPO2',
};

/**
 * Check if smoothing is allowed for a governed biomarker
 */
function checkGovernorForBiomarker(biomarker: string): { allowed: boolean; reason: string } {
  const parameter = GOVERNED_BIOMARKERS[biomarker.toLowerCase()] || GOVERNED_BIOMARKERS[biomarker];
  
  if (!parameter) {
    // Not a governed biomarker, smoothing is allowed
    return { allowed: true, reason: 'Not a governed biomarker' };
  }
  
  // Build context for governor check
  const ctx: SmoothingContext = {
    ...createDefaultSmoothingContext(parameter, 'post_estimation'),
    userState: currentGovernorContext.userState ?? 'UNKNOWN',
    motionDetected: currentGovernorContext.motionDetected ?? false,
    lightingChanged: currentGovernorContext.lightingChanged ?? false,
    consistencyPassed: currentGovernorContext.consistencyPassed ?? true,
  };
  
  const result = evaluateSmoothingGovernor(ctx, 'median_of_last_n_scans');
  return { allowed: result.allowed, reason: result.reason };
}

/**
 * Apply three-stage EMA smoothing
 * 
 * TRUTH-ONLY MODE: When enabled, returns raw values without smoothing.
 * This ensures each measurement window is stateless with no carry-forward.
 * 
 * GOVERNED SMOOTHING: When smoothing is enabled, HR/RR/SpO2 are checked
 * against smoothing governors before applying EMA.
 */
export const applyMultiSignalEMA = (
  biomarker: string,
  rppg_raw: number,
  facial_raw: number,
  fused_raw: number,
  vfsqi: VFSQIResult,
  config: EMAConfig = DEFAULT_CONFIG
): { rppg: number; facial: number; fused: number } => {
  // TRUTH-ONLY MODE: No smoothing, no state, no carry-forward
  if (truthOnlyModeEnabled) {
    return {
      rppg: rppg_raw,
      facial: facial_raw,
      fused: fused_raw,
    };
  }
  
  // Check if this biomarker is governed and if smoothing is allowed
  const governorCheck = checkGovernorForBiomarker(biomarker);
  if (!governorCheck.allowed) {
    console.log(`🚫 [EMA Governor] ${biomarker}: Smoothing blocked - ${governorCheck.reason}`);
    // Return raw values without smoothing
    return {
      rppg: rppg_raw,
      facial: facial_raw,
      fused: fused_raw,
    };
  }

  // Legacy mode: Apply EMA smoothing (disabled by default)
  // Adjust alpha values based on VF-SQI
  const alphas = adjustAlphasBasedOnSQI(config, vfsqi.vfsqi);

  // Stage 1: rPPG channel EMA
  const rppg_smoothed = emaSmooth(
    biomarker,
    rppg_raw,
    emaState.rppg,
    alphas.rppg
  );

  // Stage 2: Facial channel EMA
  const facial_smoothed = emaSmooth(
    biomarker,
    facial_raw,
    emaState.facial,
    alphas.facial
  );

  // Stage 3: Fusion-level EMA
  const fused_smoothed = emaSmooth(
    biomarker,
    fused_raw,
    emaState.fused,
    alphas.fusion
  );

  return {
    rppg: rppg_smoothed,
    facial: facial_smoothed,
    fused: fused_smoothed,
  };
};

/**
 * Adjust alpha values based on SQI
 * - If VF-SQI < 50 → Alphas reduced by 40% (more smoothing)
 * - If VF-SQI > 80 → Alphas increased by 20% (less smoothing, more responsive)
 */
const adjustAlphasBasedOnSQI = (config: EMAConfig, vfsqi: number) => {
  let multiplier = 1.0;

  if (vfsqi < 50) {
    multiplier = 0.6; // Reduce by 40%
  } else if (vfsqi > 80) {
    multiplier = 1.2; // Increase by 20%
  }

  return {
    rppg: Math.min(1.0, config.baseAlphaRPPG * multiplier),
    facial: Math.min(1.0, config.baseAlphaFacial * multiplier),
    fusion: Math.min(1.0, config.baseAlphaFusion * multiplier),
  };
};

/**
 * Single-channel EMA smoothing
 * Smoothed = Alpha * Current + (1 - Alpha) * Previous
 */
const emaSmooth = (
  biomarker: string,
  current: number,
  state: Record<string, number>,
  alpha: number
): number => {
  const previous = state[biomarker] || current;
  const smoothed = alpha * current + (1 - alpha) * previous;
  state[biomarker] = smoothed;
  return smoothed;
};

/**
 * Reset EMA state (useful for new sessions)
 */
export const resetEMAState = (): void => {
  emaState = {
    rppg: {},
    facial: {},
    fused: {},
  };
};

/**
 * Get current EMA state (for diagnostics)
 */
export const getEMAState = (): EMAState => {
  return { ...emaState };
};
