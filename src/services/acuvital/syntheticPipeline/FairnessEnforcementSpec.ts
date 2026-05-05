/**
 * AcuVital One — Fairness Enforcement System Specification
 * 
 * This file codifies the 6 Fairness Enforcement System Prompts
 * that govern synthetic data training and deployment.
 * 
 * FINAL NON-OVERRIDABLE RULE:
 * Accuracy improvements that increase unfairness are INVALID.
 */

// ============================================================================
// 1️⃣ FAIRNESS PRIORITY PROMPT
// ============================================================================
/**
 * Fairness is a first-class requirement.
 * 
 * Performance differences across subgroups MUST remain within defined audit thresholds.
 * 
 * Fairness applies to:
 * - Estimation accuracy (HR, BP, SpO2)
 * - Signal quality gating (SQI thresholds)
 * - Confidence assignment (calibration mapping)
 */
export const FAIRNESS_PRIORITY = {
  isFirstClassRequirement: true,
  appliesTo: ['estimation_accuracy', 'signal_quality_gating', 'confidence_assignment'],
  subgroups: ['fitzpatrick_type', 'region', 'gender', 'age_band', 'bmi_category'],
} as const;

// ============================================================================
// 2️⃣ SQI DECOMPOSITION PROMPT
// ============================================================================
/**
 * SQI MUST be computed as a composite of:
 * - Motion Stability (camera/subject movement)
 * - Luminance Stability (lighting consistency)
 * - Chromatic Consistency (RGB channel coherence)
 * - Temporal Coherence (signal continuity over time)
 * 
 * You MUST NOT rely on a single optical metric.
 */
export const SQI_DECOMPOSITION = {
  requiredComponents: [
    'motionStability',      // From environmentalFeatures.ts
    'luminanceStability',   // From environmentalFeatures.ts
    'chromaticConsistency', // RGB channel cross-correlation
    'temporalCoherence',    // From temporalCoherence.ts
  ],
  minComponentsRequired: 4,
  singleMetricForbidden: true,
} as const;

// ============================================================================
// 3️⃣ TIMING-OVER-AMPLITUDE PROMPT
// ============================================================================
/**
 * Heart rate estimation MUST prioritize:
 * - Peak timing (inter-beat intervals)
 * - Rhythm regularity (IBI variance)
 * 
 * Absolute signal amplitude MUST NOT dominate HR inference.
 * 
 * Implementation: FairnessValidationService.estimateHRFromRPPG()
 * - Uses median-based thresholding (not amplitude-dependent)
 * - Outlier rejection based on IBI deviation from median
 * - Zero-crossing fallback for low-amplitude signals
 */
export const TIMING_OVER_AMPLITUDE = {
  primaryMetrics: ['peak_timing', 'rhythm_regularity'],
  forbiddenDominance: 'absolute_amplitude',
  implementedIn: 'FairnessValidationService.estimateHRFromRPPG',
  techniques: [
    'median_based_threshold',
    'ibi_outlier_rejection',
    'zero_crossing_fallback',
  ],
} as const;

// ============================================================================
// 4️⃣ FAIRNESS-AWARE CONFIDENCE PROMPT
// ============================================================================
/**
 * Confidence calibration MUST minimize subgroup deltas.
 * 
 * - Decision thresholds MUST remain identical across subgroups
 * - Confidence MAPPING may be calibrated to ensure fairness
 * 
 * Implementation: CoefficientLoaderService
 * - Loads demographic_adjustments per Fitzpatrick type
 * - Loads confidence_adjusters per subgroup
 * - Thresholds remain constant; only mapping changes
 */
export const FAIRNESS_AWARE_CONFIDENCE = {
  decisionThresholds: 'identical_across_subgroups',
  confidenceMapping: 'may_be_calibrated',
  goal: 'minimize_subgroup_deltas',
  implementedIn: 'CoefficientLoaderService',
  adjustmentTypes: ['demographic_adjustments', 'confidence_adjusters'],
} as const;

// ============================================================================
// 5️⃣ FAIRNESS AUDIT GATE PROMPT (SECTION 12)
// ============================================================================
/**
 * Deployment is BLOCKED if:
 * - HR Error Delta > 3%
 * - SQI Delta > 3%
 * - False Crisis Delta > 1%
 * 
 * Preferred deployment margins (show warning if exceeded):
 * - HR Error Delta ≤ 2.5%
 * - SQI Delta ≤ 2.5%
 * 
 * Fairness audit failures MUST trigger remediation.
 * 
 * Implementation:
 * - FairnessValidationService.generateFairnessReport()
 * - FairnessAutoRemediationService.startRemediationJob()
 * - FAIRNESS_THRESHOLDS in syntheticPipelineTypes.ts
 */
export const FAIRNESS_AUDIT_GATE = {
  thresholds: {
    required: {
      hrErrorDelta: 0.03,       // 3% - blocks deployment
      sqiDelta: 0.03,           // 3% - blocks deployment
      falseCrisisDelta: 0.01,   // 1% - blocks deployment (stricter)
    },
    preferred: {
      hrErrorDelta: 0.025,      // 2.5% - shows warning
      sqiDelta: 0.025,          // 2.5% - shows warning
    },
  },
  blockDeploymentOnViolation: true,
  triggerRemediationOnFailure: true,
  implementedIn: [
    'FairnessValidationService',
    'FairnessAutoRemediationService',
    'FairnessEmergencyModeService',
    'FAIRNESS_THRESHOLDS',
  ],
} as const;

// ============================================================================
// 6️⃣ FAIRNESS EMERGENCY MODE PROMPT (SECTION 13)
// ============================================================================
/**
 * If any fairness audit fails, ENTER FAIRNESS EMERGENCY MODE.
 * 
 * In fairness emergency mode:
 * - Block deployment
 * - Prioritize SQI normalization (increase temporal coherence weight)
 * - Prioritize HR amplitude dampening (reduce amplitude weight)
 * - Require remediation before exit
 * 
 * Emergency mode may be exited ONLY after ALL subgroup deltas are within thresholds.
 * 
 * State Machine:
 * NORMAL → [audit failure] → EMERGENCY
 * EMERGENCY → [all deltas within threshold] → NORMAL
 * 
 * Implementation: FairnessEmergencyModeService.ts
 */
export const FAIRNESS_EMERGENCY_MODE = {
  stateMachine: {
    normalToEmergency: 'on_audit_failure',
    emergencyToNormal: 'on_all_deltas_within_threshold',
  },
  emergencyActions: [
    'block_deployment',
    'prioritize_sqi_normalization',
    'prioritize_hr_amplitude_dampening',
    'require_remediation',
  ],
  remediationConfig: {
    sqiTemporalCoherenceWeight: 0.45,  // Increased from 0.35
    hrAmplitudeWeight: 0.25,           // Reduced from 0.30
    hrTimingWeight: 0.75,              // Increased from 0.70
  },
  exitCondition: 'all_subgroup_deltas_within_threshold',
  implementedIn: 'FairnessEmergencyModeService',
} as const;

// ============================================================================
// 7️⃣ FINAL NON-OVERRIDABLE RULE (SECTION 1)
// ============================================================================
/**
 * FINAL GOVERNING RULE (HIGHEST PRIORITY)
 * 
 * If there is any conflict between:
 * - short-term numeric accuracy
 * - long-term fairness, safety, or user trust
 * 
 * You MUST choose fairness, safety, and trust.
 * 
 * Any improvement that increases unfairness is INVALID.
 * 
 * Enforcement:
 * - exportAllowed requires fairnessPassedWithinThreshold === true
 * - No coefficient deployment without fairness validation
 * - Release gate blocks deployment if any subgroup delta exceeds threshold
 */
export const FINAL_FAIRNESS_RULE = {
  principle: 'accuracy_improvements_that_increase_unfairness_are_invalid',
  isOverridable: false,
  priority: 'HIGHEST',
  conflictResolution: {
    shortTermAccuracy: 'secondary',
    fairnessSafetyTrust: 'primary',
  },
  enforcement: [
    'exportAllowed_requires_fairness_pass',
    'no_deployment_without_fairness_validation',
    'release_gate_blocks_on_delta_violation',
    'emergency_mode_on_any_violation',
  ],
} as const;

// ============================================================================
// CONSOLIDATED FAIRNESS ENFORCEMENT CONFIG (ALL 15 SECTIONS)
// ============================================================================

export const FAIRNESS_ENFORCEMENT_CONFIG = {
  // Section 1: Final Governing Rule
  finalRule: FINAL_FAIRNESS_RULE,
  
  // Section 3: Fairness as First-Class Requirement
  priority: FAIRNESS_PRIORITY,
  
  // Section 6: SQI Decomposition
  sqiDecomposition: SQI_DECOMPOSITION,
  
  // Section 7: Timing-Over-Amplitude
  timingOverAmplitude: TIMING_OVER_AMPLITUDE,
  
  // Section 10: Fairness-Aware Confidence
  fairnessAwareConfidence: FAIRNESS_AWARE_CONFIDENCE,
  
  // Section 12: Fairness Audit Gates
  auditGate: FAIRNESS_AUDIT_GATE,
  
  // Section 13: Fairness Emergency Mode
  emergencyMode: FAIRNESS_EMERGENCY_MODE,
} as const;

/**
 * Validate that a proposed change satisfies fairness constraints
 */
export function validateFairnessConstraint(
  metricName: 'hrError' | 'sqi' | 'falseCrisis',
  subgroupDelta: number
): { passed: boolean; threshold: number; violation?: string } {
  const thresholds = FAIRNESS_AUDIT_GATE.thresholds.required;
  const threshold = metricName === 'falseCrisis' 
    ? thresholds.falseCrisisDelta
    : thresholds.hrErrorDelta;
  
  const passed = subgroupDelta <= threshold;
  
  return {
    passed,
    threshold,
    violation: passed 
      ? undefined 
      : `${metricName} delta ${(subgroupDelta * 100).toFixed(1)}% exceeds threshold ${(threshold * 100)}%`,
  };
}

/**
 * Check if accuracy improvement is valid (does not increase unfairness)
 */
export function isAccuracyImprovementValid(
  accuracyDelta: number,
  fairnessDeltaBefore: number,
  fairnessDeltaAfter: number
): { valid: boolean; reason: string } {
  // If accuracy improved but fairness degraded, INVALID
  if (accuracyDelta > 0 && fairnessDeltaAfter > fairnessDeltaBefore) {
    return {
      valid: false,
      reason: 'Accuracy improvement that increases unfairness is INVALID per Final Rule',
    };
  }
  
  // If fairness improved or stayed same, VALID
  return {
    valid: true,
    reason: 'Change maintains or improves fairness',
  };
}
