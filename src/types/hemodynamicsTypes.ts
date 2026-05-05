/**
 * AcuVital One - Hemodynamics Types
 * 🔒 AUTHORITATIVE 6-STEP DECISION ENGINE
 * 
 * GOVERNING PRINCIPLES:
 * 1. High SQI means clean signal, NOT guaranteed physiological truth
 * 2. Physiological sanity and persistence ALWAYS override single-scan extremity
 * 3. Blood pressure is a dynamic physiological variable
 * 4. Heart rate stability does NOT invalidate blood pressure variability
 * 5. Suppressing true BP changes is considered a CRITICAL FAILURE
 */

// ============= PHYSIOLOGICAL STATE CLASSIFICATION =============

/**
 * Hemodynamic State Types
 * MUST classify every scan into one of these states
 */
export type HemodynamicState = 
  | 'STABLE'            // Normal, equilibrium state
  | 'VASCULAR_DOMINANT' // BP deviation with stable HR - vascular mechanism
  | 'CARDIAC_DRIVEN'    // HR variability driving BP changes
  | 'TRANSITIONAL'      // State transitioning between others
  | 'LOW_CONFIDENCE';   // Signal quality or extreme deviation

/**
 * Subtype for LOW_CONFIDENCE state
 * Distinguishes between signal quality issues, extreme deviations, and reality guard
 */
export type LowConfidenceSubtype = 'Signal' | 'ExtremeDeviation' | 'RealityGuard' | 'SpikeDetected' | null;

/**
 * Ground Truth Flags for Synthetic Data
 * Each synthetic record MUST include these labels
 */
export interface HemodynamicStateFlags {
  HR_STABLE: boolean;              // Rolling HR range ≤ 8 bpm, SD ≤ 2.5 bpm
  BP_PERSISTENT: boolean;          // BP deviation persists ≥ 5 scans
  MEDICATION_ADJUSTMENT: boolean;  // Antihypertensive titration context
}

// ============= EXTREME DEVIATION GUARD (EDG) =============

/**
 * Extreme Deviation Guard Result
 * Per user requirements - Step 2 of the 6-step decision engine
 */
export interface ExtremeDeviationResult {
  isExtreme: boolean;
  deltaSBP: number;
  deltaDBP: number;
  absSbpLimit: number;         // max(30, 0.25 × anchor)
  absDbpLimit: number;         // max(20, 0.25 × anchor)
  sqiAtDetection: number;
  isPersistent: boolean;       // ≥3 of last 5 scans
  persistentCount: number;
  shouldOverrideState: boolean;
  enforcedAnchorWeight: number;
  rawBpMustNotDisplay: boolean;
}

// ============= STATE CONFIGURATION =============

/**
 * State Configuration for anchoring and smoothing
 * Per Step 5 of the 6-step decision engine
 */
export interface StateConfig {
  anchorWeight: { min: number; max: number; default: number };
  anchorUpdateRate: number;
  smoothing: 'normal' | 'medium' | 'loose' | 'high';
  preserveBpVariability?: boolean;
}

/**
 * State-specific configurations per Step 5
 */
/**
 * DYNAMIC VITALS FIX: Reduced anchor weights to allow signal-derived values 
 * to reflect real physiological changes (BP/HR are inherently dynamic)
 * 
 * Previous weights (70-95%) were too aggressive, causing "stuck at baseline" behavior.
 * New weights give signal ~40-70% influence to show real variation.
 */
export const STATE_ANCHOR_CONFIGS: Record<HemodynamicState, StateConfig> = {
  STABLE: {
    // Fix 4: Increased to 45-60% → anchor gets 55% weight to correct overestimation
    anchorWeight: { min: 0.45, max: 0.60, default: 0.55 },
    anchorUpdateRate: 0.10,
    smoothing: 'normal',
  },
  VASCULAR_DOMINANT: {
    // KEPT LOW: Signal-dominant for real BP variability
    anchorWeight: { min: 0.05, max: 0.15, default: 0.10 },
    anchorUpdateRate: 0.20,
    smoothing: 'loose',
    preserveBpVariability: true,
  },
  CARDIAC_DRIVEN: {
    // REDUCED: Was 40-60%, now 25-40% → signal gets 60-75% weight  
    anchorWeight: { min: 0.25, max: 0.40, default: 0.30 },
    anchorUpdateRate: 0.12,
    smoothing: 'medium',
  },
  TRANSITIONAL: {
    // REDUCED: Was 50-65%, now 30-45% → signal gets 55-70% weight
    anchorWeight: { min: 0.30, max: 0.45, default: 0.35 },
    anchorUpdateRate: 0.10,
    smoothing: 'medium',
  },
  LOW_CONFIDENCE: {
    // v9.1.0: Further reduced from 50-70% → 40-60% to allow signal expression with moderate SQI
    anchorWeight: { min: 0.40, max: 0.60, default: 0.50 },
    anchorUpdateRate: 0.03, // Slow but not zero
    smoothing: 'high',
  },
};

// ============= VASCULAR DOMINANT EPISODES =============

/**
 * Vascular Dominant Episode Parameters
 * MANDATORY for ≥25% of hypertensive synthetic samples
 */
export type VascularDominantTrigger = 
  | 'vasoconstriction'
  | 'vasodilation' 
  | 'sodium_shift'
  | 'medication_titration';

export interface VascularDominantEpisode {
  startScanIndex: number;
  endScanIndex: number;
  durationScans: number;
  sbpExcursion: number;
  dbpExcursion: number;
  hrVariance: number;
  trigger: VascularDominantTrigger;
}

// ============= STRUCTURAL VS FUNCTIONAL BP =============

export interface StructuralFunctionalBP {
  structural: {
    sbp: number;
    dbp: number;
    driftRatePerDay: number;
  };
  functional: {
    sbpDelta: number;
    dbpDelta: number;
    timeScaleMinutes: number;
  };
  noise: number;
}

// ============= HR STABILITY CRITERIA =============

export interface HRStabilityCriteria {
  rollingRange: number;        // ≤ 8 bpm
  rollingSD: number;           // ≤ 2.5 bpm
  isStable: boolean;
  hrVariance?: number;         // For CARDIAC_DRIVEN detection (≥10 bpm triggers)
}

// ============= STATE DETECTION RESULT =============

/**
 * Complete State Detection Result
 * Extended for 6-step decision engine
 */
export interface StateDetectionResult {
  state: HemodynamicState;
  subtype: LowConfidenceSubtype;
  flags: HemodynamicStateFlags;
  hrStability: HRStabilityCriteria;
  bpDeviation: {
    systolic: number;
    diastolic: number;
  };
  extremeDeviation: ExtremeDeviationResult;
  sqiScore: number;
  confidence: number;
  reasoning: string;
  // Step 5 outputs
  anchorWeight: number;
  anchorUpdateRate: number;
  smoothing: 'normal' | 'medium' | 'loose' | 'high';
  rawBpMustNotDisplay: boolean;
  interpretation?: string;      // Step 6 display text
}

// ============= SCAN HISTORY ENTRY =============

export interface ScanHistoryEntry {
  hr: number;
  sbp: number;
  dbp: number;
  sqi: number;
  timestamp: Date;
  isExtremeDeviation?: boolean;
}

// ============= ANCHOR WEIGHT ADJUSTMENTS (LEGACY COMPAT) =============

export interface AnchorWeightAdjustment {
  state: HemodynamicState;
  anchorWeight: number;
  signalWeight: number;
  confidenceMultiplier: number;
}

export const STATE_ANCHOR_WEIGHTS: Record<HemodynamicState, AnchorWeightAdjustment> = {
  STABLE: {
    state: 'STABLE',
    anchorWeight: 0.75,
    signalWeight: 0.25,
    confidenceMultiplier: 1.0,
  },
  VASCULAR_DOMINANT: {
    state: 'VASCULAR_DOMINANT',
    anchorWeight: 0.15,
    signalWeight: 0.85,
    confidenceMultiplier: 1.15,
  },
  CARDIAC_DRIVEN: {
    state: 'CARDIAC_DRIVEN',
    anchorWeight: 0.50,
    signalWeight: 0.50,
    confidenceMultiplier: 0.9,
  },
  TRANSITIONAL: {
    state: 'TRANSITIONAL',
    anchorWeight: 0.55,
    signalWeight: 0.45,
    confidenceMultiplier: 0.85,
  },
  LOW_CONFIDENCE: {
    state: 'LOW_CONFIDENCE',
    anchorWeight: 0.85,
    signalWeight: 0.15,
    confidenceMultiplier: 0.6,
  },
};

// ============= THRESHOLDS (6-STEP ENGINE) =============

export const HEMODYNAMICS_THRESHOLDS = {
  // ─────────────────────────────────────────────────────
  // HOT FIX: USER REALITY GUARD (URG) — Step 0
  // Catches impossible values BEFORE any other processing
  // ─────────────────────────────────────────────────────
  // RESTORED SAFE LIMITS: Prevents runaway values (176/110 bug fix)
  URG_SBP_ABSOLUTE_MAX: 160,           // RESTORED from 180 - block extreme readings
  URG_SBP_ANCHOR_DELTA: 30,            // RESTORED from 45 - tighter anchor adherence
  URG_DBP_ABSOLUTE_MAX: 100,           // RESTORED from 115 - block extreme readings
  URG_DBP_ANCHOR_DELTA: 20,            // RESTORED from 30 - tighter anchor adherence
  URG_HR_ABSOLUTE_MAX: 95,             // RESTORED from 110 - block extreme readings
  URG_HR_ANCHOR_DELTA: 20,             // RESTORED from 30 - tighter anchor adherence
  URG_ANCHOR_WEIGHT: 0.85,             // RESTORED from 0.60 - 85% anchor weighting
  URG_PERSISTENCE_REQUIRED: 3,         // RESTORED from 2 - require consistency

  // ─────────────────────────────────────────────────────
  // HR-BP DECOUPLING (relaxed thresholds)
  // ─────────────────────────────────────────────────────
  HR_DECOUPLING_THRESHOLD: 25,         // Raised from 15 - allow more HR variation
  HR_DECOUPLING_CLAMP_DELTA: 10,       // Raised from 5 - larger clamp delta
  HR_RR_VARIANCE_THRESHOLD: 5000,      // Raised from 3000 - more tolerance

  // ─────────────────────────────────────────────────────
  // HOT FIX: SINGLE-SCAN SPIKE SUPPRESSION
  // Blocks teleport jumps
  // ─────────────────────────────────────────────────────
  SPIKE_CURRENT_THRESHOLD_PCT: 0.25,   // Current > 25% = spike
  SPIKE_PREVIOUS_THRESHOLD_PCT: 0.10,  // Previous < 10% = baseline
  SPIKE_ANCHOR_WEIGHT: 0.90,           // 90% anchor when spike detected

  // ─────────────────────────────────────────────────────
  // HOT FIX: CAMERA ARTIFACT SENTINEL
  // Freezes estimation during optical instability
  // ─────────────────────────────────────────────────────
  OPTICAL_LUMINANCE_CHANGE_MAX: 0.20,  // Max 20% luminance change
  OPTICAL_ROI_SHIFT_MAX: 0.15,         // Max 15% ROI area shift

  // ─────────────────────────────────────────────────────
  // STEP 1: SIGNAL GATE
  // ─────────────────────────────────────────────────────
  SQI_SIGNAL_GATE: 0.50,              // v9.1.0: Lowered from 0.70 — SNR 56% + good OD should pass gate
  ANCHOR_WEIGHT_SIGNAL_GATE: 0.70,    // v9.1.0: Lowered from 0.90 — allow 30% signal even when gate triggers
  
  // ─────────────────────────────────────────────────────
  // STEP 2: EXTREME DEVIATION GUARD (EDG)
  // ─────────────────────────────────────────────────────
  SQI_EXTREME_DEVIATION: 0.90,           // SQI ≥ 0.90 triggers EDG check
  EDG_SBP_ABSOLUTE: 30,                  // mmHg absolute limit
  EDG_SBP_PERCENT: 0.25,                 // 25% of anchor
  EDG_DBP_ABSOLUTE: 20,                  // mmHg absolute limit
  EDG_DBP_PERCENT: 0.25,                 // 25% of anchor
  ANCHOR_WEIGHT_EXTREME_DEVIATION: 0.80, // ≥80% anchor weight when EDG triggers
  
  // ─────────────────────────────────────────────────────
  // STEP 3: STATE CLASSIFICATION THRESHOLDS
  // ─────────────────────────────────────────────────────
  STABLE_SBP_THRESHOLD: 10,              // ΔSBP < 10 for STABLE
  STABLE_DBP_THRESHOLD: 7,               // ΔDBP < 7 for STABLE
  VASCULAR_DOMINANT_SBP_THRESHOLD: 15,   // ΔSBP ≥ 15 for VASCULAR_DOMINANT
  VASCULAR_DOMINANT_DBP_THRESHOLD: 10,   // ΔDBP ≥ 10 for VASCULAR_DOMINANT
  SQI_VASCULAR_DOMINANT: 0.85,           // SQI ≥ 0.85 required for VASCULAR_DOMINANT
  HR_VARIANCE_CARDIAC_DRIVEN: 10,        // HR variance ≥ 10 bpm for CARDIAC_DRIVEN
  
  // ─────────────────────────────────────────────────────
  // STEP 4: PERSISTENCE OVERRIDE
  // ─────────────────────────────────────────────────────
  PERSISTENCE_THRESHOLD: 3,              // ≥3 of 5 scans
  PERSISTENCE_WINDOW: 5,                 // Last 5 scans
  
  // ─────────────────────────────────────────────────────
  // HR STABILITY (unchanged from original)
  // ─────────────────────────────────────────────────────
  HR_STABLE_RANGE_MAX: 8,
  HR_STABLE_SD_MAX: 2.5,
  HR_MEAN: 67,
  HR_SD: 6,
  HR_BOUNDS_MIN: 52,
  HR_BOUNDS_MAX: 85,
  
  // ─────────────────────────────────────────────────────
  // LEGACY COMPATIBILITY
  // ─────────────────────────────────────────────────────
  SQI_THRESHOLD: 0.50,                   // Alias for SQI_SIGNAL_GATE (v9.1.0: lowered)
  ANCHOR_REGRESSION_SBP: 10,
  ANCHOR_REGRESSION_DBP: 7,
  ANCHOR_REGRESSION_SCANS: 5,
  MIN_ANCHOR_UPDATE_RATE: 0.15,
  HISTORY_WINDOW_SCANS: 5,
} as const;

// ============= CIRCADIAN MODULATION =============

export interface CircadianModulationParams {
  bpAmplitude: number;
  hrAmplitude: number;
  phaseShiftHours: number;
  isNocturnalNonDipper: boolean;
}

// ============= SQI DISTRIBUTION =============

export const SQI_DISTRIBUTION = {
  high: { range: [0.85, 1.0] as const, weight: 0.70 },
  medium: { range: [0.70, 0.85] as const, weight: 0.20 },
  low: { range: [0.35, 0.70] as const, weight: 0.10 },
} as const;
