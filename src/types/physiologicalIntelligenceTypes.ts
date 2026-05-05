/**
 * AcuVital One - Physiological Intelligence Layer Types
 * 
 * 🔒 MASTER PROMPT PACK IMPLEMENTATION
 * 
 * GOVERNING PRINCIPLE:
 * AcuVital One prioritizes physiological truth over visual stability.
 * If a tradeoff exists between suppressing variability and reflecting real physiology:
 * - You MUST choose physiological truth.
 * User trust is preserved by transparency, not normalization.
 */

// ============= 1️⃣ PHYSIOLOGICAL CONFIDENCE LAYER =============

/**
 * Physiological Confidence (SEPARATE from signal quality)
 * Based on: internal consistency, persistence, physiological pattern alignment
 */
export type PhysiologicalConfidenceLevel = 'High' | 'Medium' | 'Low';

export interface PhysiologicalConfidenceResult {
  level: PhysiologicalConfidenceLevel;
  score: number; // 0-1
  rationale: string[];
  factors: {
    bpHrConsistency: number;       // 0-1: Internal consistency between BP, HR, pulse
    changePersistence: number;      // 0-1: Do changes persist across scans?
    patternAlignment: number;       // 0-1: Alignment with vascular vs cardiac patterns
    pulseMorphologyMatch: number;   // 0-1: Pulse waveform matches BP/HR
  };
  // Rule: High SQI does NOT guarantee high physiological confidence
  sqiScore: number;
  confidenceVsSqiDelta: number; // Difference between physio confidence and SQI
}

// ============= 2️⃣ BP BAND REPRESENTATION =============

/**
 * BP as a Band (Never a Single Point)
 * MUST show current estimate within adaptive range
 */
export interface BPBandRepresentation {
  systolic: {
    pointEstimate: number;
    bandMin: number;
    bandMax: number;
    bandWidth: number;
    positionInBand: number; // 0-1 where current value sits
  };
  diastolic: {
    pointEstimate: number;
    bandMin: number;
    bandMax: number;
    bandWidth: number;
    positionInBand: number;
  };
  // Band width reflects recent variability and state
  variabilityContext: 'low' | 'moderate' | 'high';
  stateContext: string;
  // FORBIDDEN: Single number without context
}

// ============= 3️⃣ ADAPTATION WINDOW CONTROLLER =============

/**
 * Physiological Adaptation Window Types
 */
export type AdaptationWindowType = 
  | 'NONE'
  | 'MEDICATION'    // Antihypertensive titration
  | 'STRESS'        // Acute stress response
  | 'ILLNESS'       // Infection, fever
  | 'UNKNOWN';      // Detected but unclassified

export interface AdaptationWindow {
  type: AdaptationWindowType;
  isActive: boolean;
  startTimestamp?: Date;
  durationScans: number;
  // Rules during adaptation:
  anchorWeakeningFactor: number;    // How much to weaken baseline anchoring
  volatilityToleranceMultiplier: number; // Increase BP volatility tolerance
  alertDelayScans: number;          // Delay alerts but don't suppress
  reasoning: string;
}

// ============= 4️⃣ PULSE PRESSURE INTELLIGENCE =============

/**
 * Pulse Pressure (SBP - DBP) Analysis
 */
export type PulsePressureTrend = 'widening' | 'stable' | 'narrowing';

export interface PulsePressureAnalysis {
  current: number;                  // Current PP value
  trend: PulsePressureTrend;
  trendMagnitude: number;           // How much it's changing (mmHg)
  interpretation: string;
  // Physiological meaning:
  // - Widening PP + stable HR → vascular compliance change
  // - Narrowing PP + HR increase → cardiac or volume-driven
  isRelevantToSurface: boolean;     // Should this be shown to user?
  hrContext: 'stable' | 'increasing' | 'decreasing';
  mechanism: 'vascular_compliance' | 'cardiac_volume' | 'mixed' | 'normal';
}

// ============= 5️⃣ BAROREFLEX PLAUSIBILITY =============

/**
 * BP/HR Combination Plausibility Check
 */
export type PlausibilityLevel = 'high' | 'moderate' | 'low' | 'implausible';

export interface BaroreflexPlausibility {
  level: PlausibilityLevel;
  score: number; // 0-1
  reasoning: string;
  // Plausibility rules:
  // - BP ↑ + HR stable = VALID (vascular)
  // - BP ↑ + HR slight ↓ = HIGHLY PLAUSIBLE (baroreflex)
  // - BP ↑ + HR large ↑ = suggests stress/cardiac drive
  bpChange: number;
  hrChange: number;
  expectedHrResponse: string;
  // NEVER auto-correct BP values silently
  correctionApplied: false; // Always false - we flag, not correct
}

// ============= 6️⃣ NIGHTTIME LOGIC =============

/**
 * Nighttime-Specific Physiological Logic
 */
export interface NighttimeAnalysis {
  isNighttime: boolean;
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night';
  hour: number;
  // Dipping analysis
  expectedDip: { sbp: number; dbp: number }; // Expected nocturnal reduction
  actualDip: { sbp: number; dbp: number } | null;
  isDipping: boolean | null;
  nonDipperFlag: boolean;
  reasoning: string;
  // Rule: NEVER normalize nighttime BP to daytime baselines
}

// ============= 7️⃣ EARLY INSTABILITY DETECTION =============

/**
 * Pre-Alert Instability Layer
 */
export interface InstabilityDetection {
  isDetected: boolean;
  type: 'none' | 'bp_variance_increasing' | 'hr_hr_dissociation' | 'pattern_emerging';
  severity: 'none' | 'mild' | 'moderate' | 'significant';
  // Rule: Increasing BP variance + preserved HR stability = instability flag
  bpVarianceMetric: number;
  hrStabilityPreserved: boolean;
  // Language: Preventive, not alarming
  message: string;
  trendIndicator: 'stable' | 'emerging' | 'progressing';
}

// ============= 8️⃣ CHANGE EXPLANATION ENGINE =============

/**
 * "Why Did This Change?" Explanation
 */
export interface ChangeExplanation {
  changeType: 'bp_increase' | 'bp_decrease' | 'hr_change' | 'pattern_shift';
  magnitude: number;
  // Must reference physiology, not algorithms
  explanation: string;
  // Must explain what stayed stable
  stableFactors: string[];
  changingFactors: string[];
  // FORBIDDEN phrases (never use):
  // - "Measurement noise"
  // - "AI correction"
  // - "Calibration artifact"
  isSignificant: boolean; // True if BP change ≥10 mmHg
  physiologicalRationale: string;
}

// ============= 9️⃣ VASCULAR AGE INSIGHT =============

/**
 * Vascular Age Estimation (Trend-Based)
 */
export interface VascularAgeInsight {
  estimatedVascularAge: number;
  chronologicalAge: number;
  difference: number; // Positive = older vascular age
  direction: 'younger' | 'same' | 'older';
  // Must be based on trends, not single readings
  basedOnScans: number;
  isSufficientData: boolean;
  // Drivers
  drivers: {
    pulsePressure: 'contributing' | 'neutral' | 'favorable';
    bpVariability: 'contributing' | 'neutral' | 'favorable';
    arteryStiffnessIndex: number;
  };
  // Framed as directional insight, not diagnosis
  interpretation: string;
  disclaimer: string;
}

// ============= COMPLETE INTELLIGENCE RESULT =============

/**
 * Complete Physiological Intelligence Analysis
 * Aggregates all 9 layers
 */
export interface PhysiologicalIntelligenceResult {
  timestamp: Date;
  scanId?: string;
  
  // Core metrics
  currentBP: { systolic: number; diastolic: number };
  currentHR: number;
  sqiScore: number;
  
  // 9 Intelligence Layers
  physiologicalConfidence: PhysiologicalConfidenceResult;
  bpBand: BPBandRepresentation;
  adaptationWindow: AdaptationWindow;
  pulsePressure: PulsePressureAnalysis;
  baroreflexPlausibility: BaroreflexPlausibility;
  nighttimeAnalysis: NighttimeAnalysis;
  instabilityDetection: InstabilityDetection;
  changeExplanation: ChangeExplanation | null;
  vascularAge: VascularAgeInsight | null;
  
  // Governing principle compliance
  preservedPhysiologicalTruth: boolean;
  suppressedVariability: false; // MUST always be false
  
  // User-facing summary
  summary: {
    headline: string;
    confidence: PhysiologicalConfidenceLevel;
    keyInsights: string[];
    warnings: string[];
  };
}

// ============= CONFIGURATION =============

/**
 * Intelligence Layer Configuration
 */
export const PHYSIO_INTELLIGENCE_CONFIG = {
  // Change explanation thresholds
  SIGNIFICANT_BP_CHANGE: 10,        // mmHg - requires explanation
  SIGNIFICANT_HR_CHANGE: 10,        // bpm
  
  // Adaptation window
  MIN_ADAPTATION_SCANS: 3,          // Minimum scans to declare adaptation
  MEDICATION_ANCHOR_WEAKENING: 0.4, // Weaken anchors by 40% during medication adaptation
  STRESS_VOLATILITY_MULTIPLIER: 1.5,
  
  // Nighttime
  NIGHTTIME_START_HOUR: 22,
  NIGHTTIME_END_HOUR: 6,
  EXPECTED_NOCTURNAL_DIP_SBP: 10,   // % reduction
  EXPECTED_NOCTURNAL_DIP_DBP: 10,
  
  // Instability detection
  BP_VARIANCE_THRESHOLD: 15,        // mmHg variance triggers detection
  
  // Vascular age
  MIN_SCANS_FOR_VASCULAR_AGE: 10,
  
  // Pulse pressure
  NORMAL_PP_MIN: 30,
  NORMAL_PP_MAX: 50,
  WIDENING_THRESHOLD: 5,            // mmHg increase from baseline
  
  // Baroreflex
  EXPECTED_HR_DROP_PER_SBP_RISE: 0.5, // bpm per mmHg
  
  // BP Band Width Configuration (percentage-based for realistic medication impact)
  // 8-10% minimum band width ensures we don't imply unrealistic 2-3 point accuracy
  BP_BAND_MIN_PERCENT_SBP: 0.08,    // 8% minimum for systolic (e.g., 130 → 10 mmHg band)
  BP_BAND_MIN_PERCENT_DBP: 0.08,    // 8% minimum for diastolic (e.g., 85 → 7 mmHg band)
  BP_BAND_MAX_PERCENT_SBP: 0.12,    // 12% maximum for high variability states
  BP_BAND_MAX_PERCENT_DBP: 0.10,    // 10% maximum for diastolic
  
  // State-based band expansion multipliers
  BP_BAND_MEDICATION_MULTIPLIER: 1.15,  // 15% wider during medication adaptation
  BP_BAND_VASCULAR_MULTIPLIER: 1.10,    // 10% wider in vascular-dominant states
} as const;
