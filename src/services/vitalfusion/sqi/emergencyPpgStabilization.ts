/**
 * EMERGENCY PPG STABILIZATION & CONSISTENCY ENFORCEMENT
 * 
 * AUTHORITATIVE emergency gate that runs BEFORE any computation.
 * Overrides all other validation when triggered.
 * 
 * GLOBAL RULE: NO SIGNAL QUALITY → NO VITALS → NO HYDRATION
 * 
 * Success Criteria:
 * - HR no longer spikes to 101 or 138
 * - HRV never shows values like 200 ms
 * - SpO₂ never appears as 85%
 * - Hydration never appears as 55% without valid vitals
 * 
 * @version 2.0.0
 * @specification VitalFusion AI Emergency PPG Stabilization
 */

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type MotionLevel = 'low' | 'medium' | 'high';

export interface EmergencyGateInput {
  hr: number | null;
  hrv: number | null;
  spo2: number | null;
  hydration: number | null;
  motionLevel: MotionLevel;
  context: 'resting' | 'active' | 'unknown';
  sqiValid: boolean;
  signalDurationSeconds: number;
}

export interface EmergencyGateResult {
  shouldBlock: boolean;
  reason: string;
  blockedVitals: ('hr' | 'hrv' | 'spo2' | 'hydration')[];
  stabilizedValues: {
    hr: number | null;
    hrv: number | null;
    spo2: number | null;
    hydration: number | null;
  };
}

// ============================================================================
// EMERGENCY THRESHOLDS (NON-NEGOTIABLE)
// ============================================================================

export const EMERGENCY_THRESHOLDS = {
  // HR Emergency Rules
  HR_RESTING_MAX: 90,           // IF context == "resting" AND HR > 90: HR = NULL
  HR_MIN: 35,
  HR_MAX: 190,
  
  // HRV Hard Bounds (Values like 200ms are INVALID)
  HRV_MIN_MS: 10,
  HRV_MAX_MS: 149,              // IF HRV >= 150: HRV = NULL (using 149 as max)
  
  // SpO2 Kill Switch (85% is a prohibited artifact)
  SPO2_MIN: 90,                 // IF SpO₂ < 90: SpO₂ = NULL
  SPO2_KILL_VALUES: [85, 0.85, 88, 0, 85.0],
  
  // Hydration Dependencies
  HYDRATION_PROHIBITED_VALUES: [55, 0.55, 55.0],  // Known artifact values
  
  // Signal Requirements
  MIN_SIGNAL_DURATION_SECONDS: 30,
} as const;

// ============================================================================
// CORE EMERGENCY GATE FUNCTIONS
// ============================================================================

/**
 * HR Emergency Block
 * IF motion != LOW: HR = NULL
 * IF context == "resting" AND HR > 90: HR = NULL
 * HR must disappear under motion, not increase.
 */
export function hrEmergencyBlock(
  hr: number | null,
  motionLevel: MotionLevel,
  context: 'resting' | 'active' | 'unknown'
): { blocked: boolean; reason: string } {
  if (hr === null) {
    return { blocked: true, reason: 'HR is null' };
  }

  // Gate 1: Motion must be LOW for HR computation
  if (motionLevel !== 'low') {
    console.warn(`🚨 HR EMERGENCY BLOCK: Motion "${motionLevel}" is not "low" - HR must disappear under motion`);
    return { 
      blocked: true, 
      reason: `HR blocked: Motion state "${motionLevel}" requires HR to be unavailable (not spike)` 
    };
  }

  // Gate 2: Resting HR Guard - HR > 90 in resting context is likely motion artifact
  if (context === 'resting' && hr > EMERGENCY_THRESHOLDS.HR_RESTING_MAX) {
    console.warn(`🚨 HR EMERGENCY BLOCK: Resting HR ${hr} bpm > ${EMERGENCY_THRESHOLDS.HR_RESTING_MAX} bpm - motion artifact suspected`);
    return { 
      blocked: true, 
      reason: `Resting HR ${hr} bpm exceeds ${EMERGENCY_THRESHOLDS.HR_RESTING_MAX} bpm threshold - likely motion artifact` 
    };
  }

  // Gate 3: Absolute physiological bounds
  if (hr < EMERGENCY_THRESHOLDS.HR_MIN || hr > EMERGENCY_THRESHOLDS.HR_MAX) {
    console.warn(`🚨 HR EMERGENCY BLOCK: HR ${hr} bpm outside valid range (${EMERGENCY_THRESHOLDS.HR_MIN}-${EMERGENCY_THRESHOLDS.HR_MAX})`);
    return { 
      blocked: true, 
      reason: `HR ${hr} bpm outside physiological range (${EMERGENCY_THRESHOLDS.HR_MIN}-${EMERGENCY_THRESHOLDS.HR_MAX})` 
    };
  }

  return { blocked: false, reason: '' };
}

/**
 * SpO2 Kill Switch
 * ABSOLUTE PROHIBITION: SpO₂ < 90, SpO₂ == 85, SpO₂ == 0.85
 * Flooring, normalization, or defaulting to 85 is strictly prohibited.
 */
export function spo2KillSwitch(spo2: number | null): { killed: boolean; reason: string } {
  if (spo2 === null) {
    return { killed: true, reason: 'SpO2 is null' };
  }

  // Kill Switch: Prohibited artifact values
  const killValues: number[] = EMERGENCY_THRESHOLDS.SPO2_KILL_VALUES as unknown as number[];
  if (killValues.includes(spo2)) {
    console.warn(`🚨 SpO2 KILL SWITCH ACTIVATED: ${spo2}% is a prohibited artifact value`);
    return { 
      killed: true, 
      reason: `SpO2 ${spo2}% is a prohibited artifact value - flooring/normalization to this value is forbidden` 
    };
  }

  // Kill Switch: Below minimum threshold
  if (spo2 < EMERGENCY_THRESHOLDS.SPO2_MIN) {
    console.warn(`🚨 SpO2 KILL SWITCH ACTIVATED: ${spo2}% < ${EMERGENCY_THRESHOLDS.SPO2_MIN}% minimum`);
    return { 
      killed: true, 
      reason: `SpO2 ${spo2}% below ${EMERGENCY_THRESHOLDS.SPO2_MIN}% minimum threshold` 
    };
  }

  // Kill Switch: Above 100%
  if (spo2 > 100) {
    console.warn(`🚨 SpO2 KILL SWITCH ACTIVATED: ${spo2}% > 100% is impossible`);
    return { 
      killed: true, 
      reason: `SpO2 ${spo2}% exceeds physiological maximum of 100%` 
    };
  }

  return { killed: false, reason: '' };
}

/**
 * HRV Hard Block
 * IF HRV < 10 ms OR HRV >= 150 ms: HRV = NULL
 * HRV values such as 200 ms are invalid and must NEVER be displayed or propagated.
 */
export function hrvHardBlock(hrv: number | null): { blocked: boolean; reason: string } {
  if (hrv === null) {
    return { blocked: true, reason: 'HRV is null' };
  }

  // Hard Block: Below minimum
  if (hrv < EMERGENCY_THRESHOLDS.HRV_MIN_MS) {
    console.warn(`🚨 HRV HARD BLOCK: ${hrv} ms < ${EMERGENCY_THRESHOLDS.HRV_MIN_MS} ms minimum`);
    return { 
      blocked: true, 
      reason: `HRV ${hrv.toFixed(1)} ms below ${EMERGENCY_THRESHOLDS.HRV_MIN_MS} ms minimum - physiologically implausible` 
    };
  }

  // Hard Block: At or above maximum (values like 200ms are INVALID)
  if (hrv >= EMERGENCY_THRESHOLDS.HRV_MAX_MS + 1) {  // >= 150
    console.warn(`🚨 HRV HARD BLOCK: ${hrv} ms >= 150 ms ceiling - INVALID (values like 200ms must never appear)`);
    return { 
      blocked: true, 
      reason: `HRV ${hrv.toFixed(1)} ms >= 150 ms ceiling - physiologically implausible (values like 200ms are artifacts)` 
    };
  }

  return { blocked: false, reason: '' };
}

/**
 * Hydration Dependency Break
 * IF HR == NULL OR HRV == NULL OR SpO₂ == NULL: Hydration = NULL, STOP
 * Hydration must NEVER:
 * - infer from partial vitals
 * - reuse previous values
 * - fall back to "safe" percentages (e.g., 55%)
 */
export function hydrationDependencyBreak(
  hr: number | null,
  hrv: number | null,
  spo2: number | null
): { broken: boolean; reason: string; missingVitals: string[] } {
  const missingVitals: string[] = [];

  if (hr === null) missingVitals.push('HR');
  if (hrv === null) missingVitals.push('HRV');
  if (spo2 === null) missingVitals.push('SpO2');

  if (missingVitals.length > 0) {
    console.warn(`🚨 HYDRATION DEPENDENCY BREAK: Missing ${missingVitals.join(', ')} - Hydration computation prohibited`);
    return { 
      broken: true, 
      reason: `Hydration requires valid HR, HRV, and SpO2 - missing: ${missingVitals.join(', ')}`,
      missingVitals 
    };
  }

  return { broken: false, reason: '', missingVitals: [] };
}

/**
 * Hydration Artifact Check
 * Blocks known artifact values like 55%
 */
export function isHydrationArtifact(hydration: number | null): boolean {
  if (hydration === null) return false;
  const prohibitedValues: number[] = EMERGENCY_THRESHOLDS.HYDRATION_PROHIBITED_VALUES as unknown as number[];
  return prohibitedValues.includes(hydration);
}

// ============================================================================
// MASTER EMERGENCY GATE
// ============================================================================

/**
 * Run the complete Emergency PPG Stabilization gate
 * This is the AUTHORITATIVE gate that runs BEFORE any computation
 * 
 * @returns EmergencyGateResult with stabilized (nullified) values
 */
export function runEmergencyPPGStabilization(input: EmergencyGateInput): EmergencyGateResult {
  console.log('🔐 EMERGENCY PPG STABILIZATION: Running authoritative gate...');
  
  const blockedVitals: ('hr' | 'hrv' | 'spo2' | 'hydration')[] = [];
  const reasons: string[] = [];
  
  let stabilizedHR = input.hr;
  let stabilizedHRV = input.hrv;
  let stabilizedSpO2 = input.spo2;
  let stabilizedHydration = input.hydration;

  // ========================================
  // GATE 0: SQI MUST BE VALID
  // ========================================
  if (!input.sqiValid) {
    console.warn('🚨 EMERGENCY GATE: SQI INVALID - ALL vitals blocked');
    return {
      shouldBlock: true,
      reason: 'SQI INVALID - All PPG-derived vitals must be NULL',
      blockedVitals: ['hr', 'hrv', 'spo2', 'hydration'],
      stabilizedValues: {
        hr: null,
        hrv: null,
        spo2: null,
        hydration: null,
      },
    };
  }

  // ========================================
  // GATE 1: SIGNAL DURATION CHECK
  // ========================================
  if (input.signalDurationSeconds < EMERGENCY_THRESHOLDS.MIN_SIGNAL_DURATION_SECONDS) {
    console.warn(`🚨 EMERGENCY GATE: Signal duration ${input.signalDurationSeconds}s < ${EMERGENCY_THRESHOLDS.MIN_SIGNAL_DURATION_SECONDS}s required`);
    return {
      shouldBlock: true,
      reason: `Signal duration ${input.signalDurationSeconds}s insufficient (minimum ${EMERGENCY_THRESHOLDS.MIN_SIGNAL_DURATION_SECONDS}s required)`,
      blockedVitals: ['hr', 'hrv', 'spo2', 'hydration'],
      stabilizedValues: {
        hr: null,
        hrv: null,
        spo2: null,
        hydration: null,
      },
    };
  }

  // ========================================
  // GATE 2: HR EMERGENCY BLOCK
  // ========================================
  const hrCheck = hrEmergencyBlock(stabilizedHR, input.motionLevel, input.context);
  if (hrCheck.blocked) {
    blockedVitals.push('hr');
    reasons.push(hrCheck.reason);
    stabilizedHR = null;
  }

  // ========================================
  // GATE 3: HRV HARD BLOCK
  // ========================================
  const hrvCheck = hrvHardBlock(stabilizedHRV);
  if (hrvCheck.blocked) {
    blockedVitals.push('hrv');
    reasons.push(hrvCheck.reason);
    stabilizedHRV = null;
  }

  // ========================================
  // GATE 4: SpO2 KILL SWITCH
  // ========================================
  const spo2Check = spo2KillSwitch(stabilizedSpO2);
  if (spo2Check.killed) {
    blockedVitals.push('spo2');
    reasons.push(spo2Check.reason);
    stabilizedSpO2 = null;
  }

  // ========================================
  // GATE 5: HYDRATION DEPENDENCY BREAK
  // ========================================
  const hydrationCheck = hydrationDependencyBreak(stabilizedHR, stabilizedHRV, stabilizedSpO2);
  if (hydrationCheck.broken) {
    blockedVitals.push('hydration');
    reasons.push(hydrationCheck.reason);
    stabilizedHydration = null;
  } else if (isHydrationArtifact(stabilizedHydration)) {
    blockedVitals.push('hydration');
    reasons.push(`Hydration ${stabilizedHydration}% is a prohibited artifact value`);
    stabilizedHydration = null;
  }

  // ========================================
  // FINAL RESULT
  // ========================================
  const shouldBlock = blockedVitals.length > 0;
  const finalReason = reasons.length > 0 
    ? reasons.join('; ') 
    : 'All vitals passed emergency stabilization';

  if (shouldBlock) {
    console.warn(`🔐 EMERGENCY STABILIZATION: Blocked ${blockedVitals.join(', ')}`);
    console.warn(`   Reasons: ${finalReason}`);
  } else {
    console.log('✅ EMERGENCY STABILIZATION: All vitals passed');
  }

  return {
    shouldBlock,
    reason: finalReason,
    blockedVitals,
    stabilizedValues: {
      hr: stabilizedHR,
      hrv: stabilizedHRV,
      spo2: stabilizedSpO2,
      hydration: stabilizedHydration,
    },
  };
}

// ============================================================================
// DETERMINISM HELPER
// ============================================================================

/**
 * Compute a simple hash for determinism verification
 * For identical raw PPG inputs: output(t1) == output(t2)
 */
export function computeDeterministicHash(input: any): string {
  const str = JSON.stringify(input);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
}

/**
 * Get emergency thresholds for external reference
 */
export function getEmergencyThresholds() {
  return { ...EMERGENCY_THRESHOLDS };
}
