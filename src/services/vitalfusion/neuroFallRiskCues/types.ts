/**
 * Neuro Fall Risk Cues - Type Definitions
 * id: neuro.fall_risk.capability_register
 * 
 * GOVERNANCE GUARDRAILS:
 * - NOT fall detection (impact detection)
 * - NOT diagnosis
 * - Predictive screening ONLY
 * - Non-numeric probability outputs
 * - Consent required for alerts
 */

// ═══════════════════════════════════════════════════════════════════════════
// CAMERA SOURCE TYPES
// ═══════════════════════════════════════════════════════════════════════════

export type CameraSource = 
  | 'roof_mounted_camera' 
  | 'wall_mounted_camera' 
  | 'mobile_phone_camera' 
  | 'tablet_camera';

export interface CameraWeighting {
  source: CameraSource;
  longitudinalWeight: 'high' | 'medium' | 'low';
  perEventPrecision: 'high' | 'medium' | 'low';
}

// ═══════════════════════════════════════════════════════════════════════════
// RISK BAND OUTPUT (Non-Numeric Probability)
// ═══════════════════════════════════════════════════════════════════════════

export type FallRiskBand = 'LOW' | 'MODERATE' | 'HIGH';

// ═══════════════════════════════════════════════════════════════════════════
// MOTOR BASELINE SIGNATURE (Per-Subject)
// ═══════════════════════════════════════════════════════════════════════════

export interface MotorBaselineSignature {
  /** Baseline gait speed in meters/second */
  baselineGaitSpeed: number;
  
  /** Baseline step variability coefficient of variation */
  baselineStepVariability: number;
  
  /** Baseline turn latency in milliseconds */
  baselineTurnLatency: number;
  
  /** Baseline sit-stand time in seconds */
  baselineSitStandTime: number;
  
  /** Baseline postural sway in centimeters displacement */
  baselinePosturalSway: number;
  
  /** Number of sessions used to compute baseline */
  sessionCount: number;
  
  /** Confidence in baseline accuracy (0-1) */
  baselineConfidence: number;
  
  /** ISO timestamp of baseline computation */
  computedAt: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// NEURO-MOTOR DEVIATION SIGNALS
// ═══════════════════════════════════════════════════════════════════════════

export interface NeuroMotorDeviations {
  /** Gait variability trend deviation from baseline (0-1) */
  gaitVariabilityTrend: number;
  
  /** Step asymmetry score (0-1) */
  stepAsymmetry: number;
  
  /** Postural sway trend deviation (0-1) */
  posturalSwayTrend: number;
  
  /** Turn hesitation score (0-1) */
  turnHesitation: number;
  
  /** Sit-stand latency change from baseline (0-1) */
  sitStandLatencyChange: number;
  
  /** Recovery delay after imbalance (0-1) */
  recoveryDelayAfterImbalance: number;
  
  /** Cognitive-motor decoupling score (0-1) */
  cognitiveMotorDecoupling: number;
  
  /** Camera source that captured this observation */
  source: CameraSource;
  
  /** ISO timestamp of observation */
  timestamp: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// TEMPORAL ACCUMULATION STATE
// ═══════════════════════════════════════════════════════════════════════════

export interface TemporalAccumulationState {
  /** Persistence score: how long deviations persist (0-1) */
  persistenceScore: number;
  
  /** Frequency score: how often deviations occur (0-1) */
  frequencyScore: number;
  
  /** Recovery slowdown score: how much recovery is slowing (0-1) */
  recoverySlowdownScore: number;
  
  /** Weighted combination of all temporal factors */
  accumulatedRisk: number;
  
  /** Number of days in observation window */
  observationWindowDays: number;
}

// ═══════════════════════════════════════════════════════════════════════════
// PHYSIOLOGY SUPPORT (Optional Corroboration)
// ═══════════════════════════════════════════════════════════════════════════

export interface PhysiologySupportResult {
  /** Whether physiology data was used for support */
  used: boolean;
  
  /** Support level added to confidence (0-0.15 max) */
  supportLevel: number;
  
  /** Rationale for support usage */
  rationale: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// FALL RISK EXPLANATION
// ═══════════════════════════════════════════════════════════════════════════

export interface FallRiskExplanation {
  /** Top contributing signals to risk assessment */
  topContributors: Array<{
    signal: string;
    contribution: number;
    direction: 'increase' | 'decrease';
  }>;
  
  /** Temporal context description */
  temporalContext: string;
  
  /** Whether physiology support was used */
  physiologySupport: boolean;
  
  /** Rationale for confidence level */
  confidenceRationale: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// NEURO FALL RISK CUE OUTPUT (Non-Diagnostic)
// ═══════════════════════════════════════════════════════════════════════════

export interface NeuroFallRiskCue {
  /** Risk band: LOW, MODERATE, HIGH (NO numeric probability) */
  riskBand: FallRiskBand;
  
  /** Confidence in assessment (0-1) */
  confidenceLevel: number;
  
  /** Observation window in days */
  timeWindowDays: number;
  
  /** Direction of change over time */
  directionOfChange: 'improving' | 'stable' | 'declining';
  
  /** Camera source that contributed most to assessment */
  cameraSource: CameraSource;
  
  /** Explanation of risk assessment */
  explanation: FallRiskExplanation;
  
  /** Whether output was suppressed */
  suppressed: boolean;
  
  /** Reason for suppression if applicable */
  suppressionReason?: string;
  
  /** ISO timestamp of computation */
  computedAt: string;
}

// ═══════════════════════════════════════════════════════════════════════════
// SUPPRESSION CONTEXT
// ═══════════════════════════════════════════════════════════════════════════

export interface SuppressionContext {
  /** Camera movement dominant (not patient movement) */
  cameraMotionDominant: boolean;
  
  /** Intentional sitting detected */
  intentionalSittingDetected: boolean;
  
  /** Staff assist present */
  staffAssistPresent: boolean;
  
  /** Insufficient visibility */
  insufficientVisibility: boolean;
}

// ═══════════════════════════════════════════════════════════════════════════
// FALL RISK MESSAGING
// ═══════════════════════════════════════════════════════════════════════════

export interface FallRiskMessaging {
  /** Message for staff (clinical) */
  staffMessage: string;
  
  /** Message for user (patient-friendly) */
  userMessage: string;
  
  /** Whether consent is required for alert */
  consentRequired: boolean;
}

// ═══════════════════════════════════════════════════════════════════════════
// CAMERA ANALYTICS RESULT (From camera-analytics edge function)
// ═══════════════════════════════════════════════════════════════════════════

export interface CameraAnalyticsResult {
  /** Motion detection data */
  motionDetection?: {
    movementIntensity: number;
    direction: string;
    confidence: number;
  };
  
  /** Activity recognition data */
  activityRecognition?: {
    currentActivity: string;
    confidence: number;
    duration: number;
    assistedMovement?: boolean;
  };
  
  /** Presence detection */
  presenceDetection?: {
    personDetected: boolean;
    confidence: number;
    occupants: number;
  };
  
  /** Signal quality */
  signalQuality?: number;
}

// ═══════════════════════════════════════════════════════════════════════════
// FALL RISK INPUT
// ═══════════════════════════════════════════════════════════════════════════

export interface FallRiskInput {
  /** Camera source type */
  cameraSource: CameraSource;
  
  /** Camera analytics from edge function */
  cameraAnalytics: CameraAnalyticsResult;
  
  /** Suppression context */
  context: SuppressionContext;
  
  /** Historical deviation observations */
  deviationHistory: NeuroMotorDeviations[];
  
  /** Optional: Autonomic instability score (0-1) */
  autonomicInstability?: number;
  
  /** Optional: Respiratory rate irregularity (0-1) */
  rrIrregularity?: number;
  
  /** User consent for alerts */
  consentGiven: boolean;
}

// ═══════════════════════════════════════════════════════════════════════════
// QA REGRESSION TEST TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface QARegressionTest {
  /** Test scenario name */
  scenario: string;
  
  /** Test input data */
  input: Partial<FallRiskInput>;
  
  /** Assertion function */
  assert: (result: NeuroFallRiskCue) => boolean;
  
  /** Action on failure */
  failAction: 'block_release';
}

// ═══════════════════════════════════════════════════════════════════════════
// GOVERNOR IDS (For logging and tracing)
// ═══════════════════════════════════════════════════════════════════════════

export const FALL_RISK_GOVERNOR_IDS = {
  CAPABILITY_REGISTER: 'neuro.fall_risk.capability_register',
  CAMERA_SOURCES: 'neuro.fall_risk.camera_sources',
  CAMERA_WEIGHTING: 'neuro.fall_risk.camera_weighting',
  BASELINE_MOTOR_SIGNATURE: 'neuro.fall_risk.baseline_motor_signature',
  DEVIATION_SIGNALS: 'neuro.fall_risk.deviation_signals',
  TEMPORAL_ACCUMULATION: 'neuro.fall_risk.temporal_accumulation',
  PHYSIOLOGY_SUPPORT: 'neuro.fall_risk.physiology_support',
  OUTPUT: 'neuro.fall_risk.output',
  MESSAGING: 'neuro.fall_risk.messaging',
  SUPPRESSION: 'neuro.fall_risk.suppression',
  SYSTEM_LAW: 'neuro.fall_risk.system_law',
} as const;
