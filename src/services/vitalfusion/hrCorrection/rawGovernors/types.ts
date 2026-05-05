/**
 * Raw rPPG HR Correction Governors - Type Definitions
 * Pre-FFT / Pre-Estimation Layer Types
 * 
 * Includes Pulse-Existence Governors (v2.0):
 * - Pulse Morphology Gate
 * - Time-Domain Pulse Proof
 * - Dual-Method Coherence
 * - ROI Phase Diversity
 * - Motion & Speech Pre-Gate
 * - Exposure Correlation Gate
 * - Baseline Sanity Clamp
 */

export interface FrequencyCandidate {
  frequencyHz: number;
  power: number;
  binIndex: number;
  hrBpm: number;
  rejected: boolean;
  rejectionReason?: string;
}

export interface RawGovernorContext {
  fps: number;
  exposureSignal?: number[];
  redChannel?: number[];
  blueChannel?: number[];
  roiSignals?: Record<string, number[]>;
  rrFrequencyHz?: number;
  baselineHR?: number;
  baselineValid?: boolean;
  motionScore?: number;
  speechDetected?: boolean;
  // v5.5.0: Rest State Gate additional context
  facialTensionScore?: number;
  rrVariance?: number;
  hrSlope?: number;
  faceConfidenceHistory?: number[];
}

export interface GovernorRejection {
  governorId: string;
  candidateHz: number;
  reason: string;
  logReason: string;
}

export interface RawGovernorResult {
  filteredSignal: number[];
  frequencyCandidates: FrequencyCandidate[];
  governorsApplied: string[];
  rejections: GovernorRejection[];
  rrExtractedFirst: boolean;
  rrFrequencyHz: number | null;
  rrBreathsPerMin: number | null;
  exposureCorrelationDetected: boolean;
  colorSpaceDecorrelated: boolean;
  timeDomainValidated: boolean;
  roiAgreementPassed: boolean;
  absoluteClampApplied: boolean;
  systemLawPassed: boolean;
  finalHrCandidate: number | null;
  suppressedReason: string | null;
  
  // Pulse-Existence Governor Results
  pulseMorphologyPassed?: boolean;
  pulseTimeDomainProven?: boolean;
  dualMethodCoherent?: boolean;
  roiPhaseDiverse?: boolean;
  motionSpeechClear?: boolean;
  exposureCorrelationClear?: boolean;
  baselineSanityPassed?: boolean;
  pulseExistenceProven?: boolean;
  
  // v5.5.0: Rest State Gate Results
  restStateConfirmed?: boolean;
  restSettlingPassed?: boolean;
  settlingProgress?: number;
  facialTensionScore?: number;
}

export interface BandConstraintResult {
  filtered: number[];
  applied: boolean;
  originalBandHz: { min: number; max: number };
  constrainedBandHz: { min: number; max: number };
}

export interface RespirationFirstResult {
  rrFrequencyHz: number | null;
  rrBreathsPerMin: number | null;
  rrConfidence: number;
  extractedFirst: true;
  rrPowerSpectrum?: number[];
}

export interface ExposureOscillationResult {
  correlatedFrequencies: number[];
  rejectedCandidates: FrequencyCandidate[];
  exposureSignalDetected: boolean;
  maxCorrelation: number;
}

export interface ColorDecorrelationResult {
  decorrelatedSignal: number[];
  method: 'CHROM' | 'POS' | 'GREEN_ONLY';
  greenRedPhaseValid: boolean;
  hemoglobinDominant: boolean;
}

export interface TimeDomainValidationResult {
  pulsesPeaksDetected: number;
  medianIBI: number;
  ibiVariance: number;
  hrFromTimeDomain: number;
  validated: boolean;
  reason: string;
  logReason: string;
}

export interface RoiAgreementResult {
  agreement: boolean;
  roiFrequencies: Record<string, number>;
  maxDeviation: number;
  toleranceHz: number;
  reason: string;
}

export interface AbsoluteClampResult {
  clamped: boolean;
  suppressed: boolean;
  originalHr: number;
  resultHr: number | null;
  baselineHr: number | null;
  deviation: number;
  maxAllowedDeviation: number;
  reason: string;
}

export interface SystemLawEnforcementResult {
  passed: boolean;
  violations: string[];
  governorsEnforced: string[];
  statement: string;
  pulseExistenceVerified?: boolean;
}

// Governor IDs matching the specification
export const RAW_GOVERNOR_IDS = {
  // Original governors
  BAND_CONSTRAINT: 'spectrasense.raw.hr.band_constraint',
  RR_FIRST_EXTRACTION: 'spectrasense.raw.rr_first_extraction',
  RR_HARMONIC_REJECTION: 'spectrasense.raw.hr.rr_harmonic_rejection',
  EXPOSURE_OSCILLATION: 'spectrasense.raw.hr.exposure_oscillation_rejection',
  COLOR_DECORRELATION: 'spectrasense.raw.color_decorrelation',
  TIME_DOMAIN_GUARD: 'spectrasense.raw.hr.time_domain_guard',
  ROI_AGREEMENT: 'spectrasense.raw.hr.roi_agreement',
  ABSOLUTE_CLAMP: 'spectrasense.raw.hr.absolute_clamp',
  SYSTEM_LAW: 'spectrasense.raw.hr.system_law',
  
  // Pulse-Existence Governors (v2.0)
  PULSE_MORPHOLOGY_GATE: 'spectrasense.pulse.morphology_gate',
  PULSE_TIME_DOMAIN_PROOF: 'spectrasense.pulse.time_domain_proof',
  DUAL_METHOD_COHERENCE: 'spectrasense.pulse.dual_method_coherence',
  ROI_PHASE_DIVERSITY: 'spectrasense.pulse.roi_phase_diversity',
  MOTION_SPEECH_PREGATE: 'spectrasense.pulse.motion_speech_pregate',
  EXPOSURE_CORRELATION_GATE: 'spectrasense.pulse.exposure_correlation_gate',
  BASELINE_SANITY_CLAMP: 'spectrasense.pulse.baseline_sanity_clamp',
  PULSE_SYSTEM_LAW: 'spectrasense.pulse.system_law',
  
  // Device-Tier Governors (Section C)
  DEVICE_TIER_PEAK_TUNING: 'spectrasense.hr.device_tier_peak_tuning',
  DEVICE_TIER_MORPHOLOGY: 'spectrasense.hr.device_tier_morphology',
  DEVICE_TIER_HRV_MIN_BEATS: 'spectrasense.hrv.device_tier_min_beats',
  
  // Arrhythmia Suppression (Section E)
  ARRHYTHMIA_IBI_IRREGULARITY: 'spectrasense.arrhythmia.ibi_irregularity_gate',
  ARRHYTHMIA_MULTI_BEAT_CONSISTENCY: 'spectrasense.arrhythmia.multi_beat_consistency',
  
  // EMERGENCY FIX GOVERNORS (v3.0)
  PULSE_SIGNAL_SOURCE_GATE: 'spectrasense.hr.force_pulse_signal',
  ABSOLUTE_HR_FLOOR: 'spectrasense.hr.absolute_floor',
  
  // ════════════════════════════════════════════════════════════════════════
  // PULSE DETECTABILITY VERDICT (v4.0) - NEW 5-PHASE PIPELINE
  // Kills the 25 bpm bug definitively
  // ════════════════════════════════════════════════════════════════════════
  PULSE_DETECTABILITY_VERDICT: 'spectrasense.hr.pulse_detectability_verdict',
  BEAT_COUNTING: 'spectrasense.hr.beat_counting',
  PHYSIOLOGICAL_BOUNDS: 'spectrasense.hr.physiological_bounds',
  FREQUENCY_VALIDATION: 'spectrasense.hr.frequency_validation',
  BASELINE_CONSISTENCY: 'spectrasense.hr.baseline_consistency',
  DISPLAY_LOGIC: 'spectrasense.hr.display_logic',
  
  // ════════════════════════════════════════════════════════════════════════
  // DUAL-CANDIDATE ARBITRATION (v5.4.0)
  // Fixes 93 BPM → ~69 BPM overestimation via baseline-anchored selection
  // ════════════════════════════════════════════════════════════════════════
  DUAL_CANDIDATE_GENERATION: 'spectrasense.hr.dual_candidate_generation',
  BASELINE_ANCHORED_ARBITRATION: 'spectrasense.hr.baseline_anchored_arbitration',
  SYMPATHETIC_DOMINANCE_REJECTION: 'spectrasense.hr.sympathetic_dominance_rejection',
  FINAL_RESTING_SANITY: 'spectrasense.hr.final_resting_sanity',
  
  // ════════════════════════════════════════════════════════════════════════
  // REST STATE GATE & SETTLING WINDOW (v5.5.0)
  // Ensures user is in confirmed resting state before accepting HR
  // ════════════════════════════════════════════════════════════════════════
  FACIAL_TENSION_ANALYZER: 'spectrasense.hr.facial_tension_analyzer',
  REST_STATE_GATE: 'spectrasense.hr.rest_state_gate',
  REST_SETTLING_WINDOW: 'spectrasense.hr.rest_settling_window',
  HR_SLOPE_TRACKER: 'spectrasense.hr.hr_slope_tracker',
  
  // ════════════════════════════════════════════════════════════════════════
  // SYSTOLIC UPSTROKE LOCK (v6.0.0)
  // Locks HR to systolic upstrokes only - FFT is secondary validation
  // ════════════════════════════════════════════════════════════════════════
  SYSTOLIC_UPSTROKE_LOCK: 'spectrasense.hr.systolic_upstroke_lock',
  COMPUTE_FROM_UPSTROKES: 'spectrasense.hr.compute_from_upstrokes',
  FFT_SECONDARY_VALIDATION: 'spectrasense.hr.frequency_secondary_validation'
} as const;

// Log reasons for audit trail
export const RAW_LOG_REASONS = {
  // Original log reasons
  BAND_CONSTRAINED: 'raw_hr_band_constrained',
  RR_EXTRACTED_BEFORE_HR: 'rr_extracted_before_hr',
  RR_HARMONIC_REJECTED: 'raw_rr_harmonic_rejected',
  EXPOSURE_REJECTED: 'exposure_oscillation_rejected',
  COLOR_DECORRELATED: 'color_space_decorrelated',
  TIME_DOMAIN_FAILED: 'raw_time_domain_failed',
  TIME_DOMAIN_VALIDATED: 'raw_time_domain_validated',
  ROI_DISAGREEMENT: 'raw_roi_disagreement',
  ROI_AGREEMENT_PASSED: 'raw_roi_agreement_passed',
  HR_EXCEEDS_LIMIT: 'raw_hr_exceeds_physiological_limit',
  HR_WITHIN_LIMIT: 'raw_hr_within_physiological_limit',
  SYSTEM_LAW_PASSED: 'system_law_passed',
  SYSTEM_LAW_VIOLATED: 'system_law_violated',
  
  // Pulse-Existence Governor log reasons (v2.0)
  PULSE_MORPHOLOGY_ABSENT: 'pulse_morphology_absent',
  PULSE_MORPHOLOGY_VALID: 'pulse_morphology_valid',
  PULSE_TIME_DOMAIN_NOT_PROVEN: 'pulse_time_domain_not_proven',
  PULSE_TIME_DOMAIN_PROVEN: 'pulse_time_domain_proven',
  PULSE_METHOD_DISAGREEMENT: 'pulse_method_disagreement',
  PULSE_METHODS_COHERENT: 'pulse_methods_coherent',
  GLOBAL_OSCILLATION_DETECTED: 'global_oscillation_detected',
  PHASE_DIVERSITY_VALID: 'phase_diversity_valid',
  PULSE_INVALIDATED_BY_MOTION_OR_SPEECH: 'pulse_invalidated_by_motion_or_speech',
  MOTION_SPEECH_CLEAR: 'motion_speech_clear',
  EXPOSURE_CORRELATED_SIGNAL: 'exposure_correlated_signal',
  EXPOSURE_CORRELATION_CLEAR: 'exposure_correlation_clear',
  PULSE_EXCEEDS_PHYSIOLOGICAL_LIMIT: 'pulse_exceeds_physiological_limit',
  BASELINE_SANITY_PASSED: 'baseline_sanity_passed',
  PULSE_EXISTENCE_PROVEN: 'pulse_existence_proven',
  PULSE_EXISTENCE_NOT_PROVEN: 'pulse_existence_not_proven',
  
  // Device-Tier log reasons (Section C)
  HR_PEAK_TUNED_BY_DEVICE: 'hr_peak_tuned_by_device',
  HR_MORPHOLOGY_TUNED_BY_DEVICE: 'hr_morphology_tuned_by_device',
  HRV_MIN_BEATS_BY_DEVICE: 'hrv_min_beats_by_device',
  
  // Arrhythmia Suppression log reasons (Section E)
  ARRHYTHMIA_LIKE_IRREGULARITY: 'arrhythmia_like_irregularity',
  INSUFFICIENT_RHYTHM_CONSISTENCY: 'insufficient_rhythm_consistency',
  RHYTHM_REGULAR: 'rhythm_regular',
  
  // EMERGENCY FIX log reasons (v3.0)
  HR_WRONG_SIGNAL_SOURCE: 'hr_wrong_signal_source',
  HR_BELOW_PHYSIOLOGICAL_FLOOR: 'hr_below_physiological_floor',
  SUBHARMONIC_DISABLED_FOR_DEBUG: 'subharmonic_disabled_for_debug',
  EMERGENCY_PEAK_RELAX: 'emergency_peak_relax',
  
  // ════════════════════════════════════════════════════════════════════════
  // PULSE DETECTABILITY VERDICT log reasons (v4.0)
  // ════════════════════════════════════════════════════════════════════════
  PULSE_NOT_DETECTABLE: 'pulse_not_detectable',
  PULSE_PROVEN: 'pulse_proven',
  INSUFFICIENT_SIGNAL: 'insufficient_signal',
  HR_COMPUTED_BY_BEAT_COUNT: 'hr_computed_by_beat_count',
  HR_OUTSIDE_PHYSIOLOGICAL_BOUNDS: 'hr_outside_physiological_bounds',
  HR_WITHIN_PHYSIOLOGICAL_BOUNDS: 'hr_within_physiological_bounds',
  HR_FREQUENCY_MISMATCH: 'hr_frequency_mismatch',
  HR_FREQUENCY_VALIDATED: 'hr_frequency_validated',
  HR_BASELINE_VIOLATION: 'hr_baseline_violation',
  HR_BASELINE_CONSISTENT: 'hr_baseline_consistent',
  
  // ════════════════════════════════════════════════════════════════════════
  // DUAL-CANDIDATE ARBITRATION log reasons (v5.4.0)
  // ════════════════════════════════════════════════════════════════════════
  DUAL_CANDIDATES_GENERATED: 'hr_dual_candidates_generated',
  HR_SELECTED_BY_BASELINE_PROXIMITY: 'hr_selected_by_baseline_proximity',
  SYMPATHETIC_SURFACE_REJECTED: 'sympathetic_surface_signal_rejected',
  HR_RESTING_EXCEEDS_BASELINE: 'hr_resting_exceeds_baseline',
  BASELINE_FALLBACK_USED: 'baseline_fallback_used',
  PULSE_CANDIDATE_SELECTED: 'pulse_candidate_selected',
  SURFACE_CANDIDATE_SELECTED: 'surface_candidate_selected',
  
  // ════════════════════════════════════════════════════════════════════════
  // REST STATE GATE & SETTLING WINDOW log reasons (v5.5.0)
  // ════════════════════════════════════════════════════════════════════════
  REST_STATE_NOT_CONFIRMED: 'rest_state_not_confirmed',
  REST_STATE_CONFIRMED: 'rest_state_confirmed',
  INSUFFICIENT_REST_SETTLING: 'insufficient_rest_settling',
  REST_SETTLING_COMPLETE: 'rest_settling_complete',
  FACIAL_TENSION_EXCEEDED: 'facial_tension_exceeded',
  RR_VARIANCE_EXCEEDED: 'rr_variance_exceeded',
  HR_SLOPE_EXCEEDED: 'hr_slope_exceeded',
  
  // ════════════════════════════════════════════════════════════════════════
  // SYSTOLIC UPSTROKE LOCK log reasons (v6.0.0)
  // ════════════════════════════════════════════════════════════════════════
  HR_LOCKED_TO_SYSTOLIC_UPSTROKES: 'hr_locked_to_systolic_upstrokes',
  INSUFFICIENT_SYSTOLIC_EVENTS: 'insufficient_systolic_events',
  FFT_REJECTED_NOT_PULSE_LOCKED: 'fft_rejected_not_pulse_locked',
  FFT_VALIDATED_PULSE_LOCKED: 'fft_validated_pulse_locked'
} as const;
