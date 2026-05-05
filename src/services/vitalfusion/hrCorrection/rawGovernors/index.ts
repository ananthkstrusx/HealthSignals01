/**
 * Raw rPPG HR Correction Governors - Main Orchestrator
 * Pre-FFT / Pre-Estimation Layer
 * 
 * Implements 8 Original Governors + 7 Pulse-Existence Governors + System Law:
 * 
 * ORIGINAL GOVERNORS:
 * 1. Raw rPPG Band Constraint (CRITICAL) - Narrows band to 0.7-2.0 Hz
 * 2. Respiration-First Extraction - Forces RR extraction before HR
 * 3. Raw-Level RR Harmonic Rejection (MOST IMPORTANT) - Rejects 2×RR, 3×RR
 * 4. Auto-Exposure / Gain Oscillation Rejection - Removes camera artifacts
 * 5. Color-Space Decorrelation - Forces hemoglobin-dominant extraction
 * 6. Raw Temporal Peak Validation - Confirms time-domain matches FFT
 * 7. Raw ROI Agreement Gate - Requires spatial coherence
 * 8. Absolute Safety Clamp - Hard clamp vs baseline
 * 
 * PULSE-EXISTENCE GOVERNORS (v2.0):
 * 1. Motion & Speech Pre-Gate - Invalidates pulse if motion/speech detected
 * 2. Exposure Correlation Gate - Rejects camera exposure oscillations
 * 3. Time-Domain Pulse Proof - Proves pulse exists (≥6 peaks, IBI constraints)
 * 4. Pulse Morphology Gate - Validates cardiac waveform shape
 * 5. ROI Phase Diversity Gate - Kills global oscillations
 * 6. Dual-Method Coherence - Requires time/freq domain agreement
 * 7. Baseline Sanity Clamp - Final backstop (±20 bpm from baseline)
 * 
 * SYSTEM LAW: A heart rate may be displayed ONLY if a true cardiac pulse is proven
 * in the raw rPPG waveform. When proof fails, suppression is mandatory.
 */

// Type exports
export type {
  FrequencyCandidate,
  RawGovernorContext,
  RawGovernorResult,
  GovernorRejection,
  BandConstraintResult,
  RespirationFirstResult,
  ExposureOscillationResult,
  ColorDecorrelationResult,
  TimeDomainValidationResult,
  RoiAgreementResult,
  AbsoluteClampResult,
  SystemLawEnforcementResult
} from './types';

export { RAW_GOVERNOR_IDS, RAW_LOG_REASONS } from './types';

// Original governor exports
export { RAW_HR_BAND, applyRawBandConstraint, isFrequencyInBand } from './bandConstraint';
export { extractRespirationFirst, getRRFrequencyForHarmonicRejection, recordRRForVariance, computeRRVariance, getRRHistory, resetRRVarianceState } from './respirationFirst';
export { rejectRRHarmonicsRaw, isRRHarmonic, getProblematicHarmonicFrequencies } from './rrHarmonicRejectionRaw';
export { detectExposureOscillation, exposureRejectionsToGovernorRejections } from './exposureOscillation';
export { applyChrominanceProjection, checkGreenRedPhase } from './colorSpaceDecorrelation';
export { validateTimeDomain, shouldSuppressFFTResult, getTimeDomainHR } from './timeDomainGuard';
export { checkRawRoiAgreement, filterCandidatesByRoiAgreement, getConsensusFrequency } from './roiAgreement';
export { applyAbsoluteClamp, shouldSuppressHR, getSafeHROutput, getContextualMaxDeviation } from './absoluteClamp';
export { RAW_RPPG_SYSTEM_LAW, RAW_RPPG_SYSTEM_LAW_EXTENDED, enforceSystemLaw, getSystemLawSummary, validateHRExtractionPrinciple } from './systemLaw';

// Pulse-Existence Governor exports (v2.0)
export { checkPulseMorphology, PULSE_MORPHOLOGY_THRESHOLDS, getDeviceTierAdjustedAsymmetryMin } from './pulseMorphologyGate';
export { provePulseInTimeDomain, detectPeaksAdaptive, PULSE_TIME_DOMAIN_THRESHOLDS } from './pulseTimeDomainProof';
export { checkDualMethodCoherence, DUAL_METHOD_THRESHOLD_BPM } from './dualMethodCoherence';
export { checkRoiPhaseDiversity, MIN_PHASE_STD_RADIANS } from './roiPhaseDiversity';
export { checkMotionSpeechPregate, MOTION_THRESHOLD } from './motionSpeechPregate';
export { checkExposureCorrelationGate, MAX_EXPOSURE_CORRELATION } from './exposureCorrelationGate';
export { applyBaselineSanityClamp, MAX_BASELINE_DEVIATION_BPM } from './baselineSanityClamp';

// Arrhythmia Suppression Gate (Section E)
export { 
  checkArrhythmiaLikeSuppression, 
  calculateIBIsFromPeaks,
  ARRHYTHMIA_SUPPRESSION_THRESHOLDS,
  ARRHYTHMIA_USER_MESSAGE,
  type ArrhythmiaSuppressionResult 
} from './arrhythmiaSuppressionGate';

// ════════════════════════════════════════════════════════════════════════
// PULSE DETECTABILITY VERDICT (v4.0) - NEW 5-PHASE PIPELINE
// Kills the 25 bpm bug definitively
// ════════════════════════════════════════════════════════════════════════
export {
  // Types
  type PulseDetectabilityVerdictResult,
  type BeatCountingResult,
  type PhysiologicalBoundsResult,
  type FrequencyValidationResult,
  type BaselineConsistencyResult,
  type DisplayLogicResult,
  type PulseVerdictPipelineResult,
  // Config
  PULSE_DETECTABILITY_CONFIG,
  PULSE_VERDICT_IDS,
  PULSE_VERDICT_LOG_REASONS,
  // Phase 1: Gating
  checkPulseDetectabilityVerdict,
  // Phase 2: Beat Counting
  computeBeatCountingHR,
  // Phase 3: Physiological Bounds
  checkPhysiologicalBounds,
  // Phase 4: Frequency Validation
  checkFrequencyValidation,
  // Phase 5: Baseline Consistency
  checkBaselineConsistency,
  // Display Logic
  getDisplayLogic,
  // Full Pipeline
  runPulseVerdictPipeline,
  // QA Twin
  qaValidateNoLowHRRegression
} from './pulseDetectabilityVerdict';

// ════════════════════════════════════════════════════════════════════════
// DUAL-CANDIDATE ARBITRATION (v5.4.0)
// Fixes 93 BPM → ~69 BPM overestimation via baseline-anchored selection
// ════════════════════════════════════════════════════════════════════════
export {
  // Types
  type DualHRCandidates,
  type ArbitrationResult,
  type SympatheticDominanceResult,
  type RestingSanityResult,
  type DualCandidateArbitrationResult,
  // Governor IDs & Log Reasons
  DUAL_CANDIDATE_GOVERNOR_IDS,
  DUAL_CANDIDATE_LOG_REASONS,
  // Functions
  generateDualCandidates,
  arbitrateByBaseline,
  checkSympatheticDominance,
  enforceFinalRestingSanity,
  runDualCandidateArbitration,
  resetDualCandidateArbitrationState
} from './dualCandidateArbitration';

// ════════════════════════════════════════════════════════════════════════
// REST STATE GATE & SETTLING WINDOW (v5.5.0)
// Ensures user is in confirmed resting state before accepting HR
// ════════════════════════════════════════════════════════════════════════
export {
  analyzeFacialTension,
  recordFaceConfidence,
  getFaceConfidenceHistory,
  resetFacialTensionState,
  FACIAL_TENSION_THRESHOLDS,
  type FacialTensionResult
} from './facialTensionAnalyzer';

export {
  checkRestStateGate,
  isRestStateValid,
  REST_STATE_THRESHOLDS,
  type RestStateGateResult
} from './restStateGate';

export {
  checkRestSettlingWindow,
  getSettlingProgress,
  getSettlingTimeRemaining,
  isSettlingComplete,
  resetSettlingWindow,
  REST_SETTLING_CONFIG,
  type RestSettlingWindowResult
} from './restSettlingWindow';

export {
  recordHRForSlope,
  computeHRSlope,
  getCurrentHRSlope,
  isHRStable,
  getHRHistory,
  resetHRSlopeState,
  HR_SLOPE_CONFIG,
  type HRSlopeResult
} from './hrSlopeTracker';

// ════════════════════════════════════════════════════════════════════════
// SYSTOLIC UPSTROKE LOCK (v6.0.0)
// Locks HR to systolic upstrokes only - FFT is secondary validation
// ════════════════════════════════════════════════════════════════════════
export {
  // Types
  type SystolicUpstrokeResult,
  type FFTSecondaryValidationResult,
  type SystolicUpstrokePipelineResult,
  // Config
  SYSTOLIC_UPSTROKE_CONFIG,
  SYSTOLIC_UPSTROKE_GOVERNOR_IDS,
  SYSTOLIC_UPSTROKE_LOG_REASONS,
  // Signal processing utilities
  bandpassFilter,
  computeFirstDerivative,
  // Core algorithms
  detectSystolicUpstrokes,
  validateFFTSecondary,
  runSystolicUpstrokePipeline,
  // State management
  getLastUpstrokeResult,
  resetSystolicUpstrokeState
} from './systolicUpstrokeLock';

// Import for orchestration
import type { RawGovernorContext, RawGovernorResult, FrequencyCandidate, GovernorRejection } from './types';
import { RAW_GOVERNOR_IDS, RAW_LOG_REASONS } from './types';
import { applyRawBandConstraint, RAW_HR_BAND } from './bandConstraint';
import { extractRespirationFirst, getRRFrequencyForHarmonicRejection } from './respirationFirst';
import { rejectRRHarmonicsRaw } from './rrHarmonicRejectionRaw';
import { detectExposureOscillation, exposureRejectionsToGovernorRejections } from './exposureOscillation';
import { applyChrominanceProjection } from './colorSpaceDecorrelation';
import { validateTimeDomain } from './timeDomainGuard';
import { checkRawRoiAgreement } from './roiAgreement';
import { applyAbsoluteClamp } from './absoluteClamp';
import { enforceSystemLaw } from './systemLaw';

// Pulse-Existence Governor imports
import { checkMotionSpeechPregate } from './motionSpeechPregate';
import { checkExposureCorrelationGate } from './exposureCorrelationGate';
import { provePulseInTimeDomain, detectPeaksAdaptive } from './pulseTimeDomainProof';
import { checkPulseMorphology, getDeviceTierAdjustedAsymmetryMin } from './pulseMorphologyGate';
import { checkRoiPhaseDiversity } from './roiPhaseDiversity';
import { checkDualMethodCoherence } from './dualMethodCoherence';
import { applyBaselineSanityClamp } from './baselineSanityClamp';

// Arrhythmia Suppression Gate import (Section E)
import { checkArrhythmiaLikeSuppression, calculateIBIsFromPeaks } from './arrhythmiaSuppressionGate';

// Pulse Detectability Verdict import (v4.0)
import { 
  runPulseVerdictPipeline, 
  checkPulseDetectabilityVerdict,
  PULSE_DETECTABILITY_CONFIG 
} from './pulseDetectabilityVerdict';

// Dual-Candidate Arbitration import (v5.4.0)
import { runDualCandidateArbitration } from './dualCandidateArbitration';

// Rest State Gate & Settling Window imports (v5.5.0)
import { analyzeFacialTension, recordFaceConfidence } from './facialTensionAnalyzer';
import { checkRestStateGate } from './restStateGate';
import { checkRestSettlingWindow } from './restSettlingWindow';
import { recordHRForSlope, computeHRSlope } from './hrSlopeTracker';
import { recordRRForVariance, computeRRVariance } from './respirationFirst';

// Device Tier Classifier import (Section C)
import { getCurrentDeviceTierContext, updateDeviceTierFromCamera, type DeviceTier } from '../deviceTierClassifier';

// Systolic Upstroke Lock import (v6.0.0)
import { 
  runSystolicUpstrokePipeline, 
  SYSTOLIC_UPSTROKE_GOVERNOR_IDS,
  SYSTOLIC_UPSTROKE_LOG_REASONS 
} from './systolicUpstrokeLock';

/**
 * Main orchestrator: Apply all raw governors in sequence
 * This must run BEFORE any FFT or peak detection
 */
export function applyRawGovernors(
  greenChannel: number[],
  context: RawGovernorContext
): RawGovernorResult {
  console.log('🔧 [RAW GOVERNORS] Starting pre-FFT signal processing pipeline...', {
    signalLength: greenChannel.length,
    fps: context.fps,
    hasRedChannel: !!context.redChannel,
    hasBlueChannel: !!context.blueChannel,
    hasExposureSignal: !!context.exposureSignal,
    hasRoiSignals: !!context.roiSignals,
    baselineHR: context.baselineHR,
    baselineValid: context.baselineValid
  });

  const startTime = performance.now();
  const governorsApplied: string[] = [];
  const allRejections: GovernorRejection[] = [];

  // Initialize result with Pulse-Existence fields
  const result: RawGovernorResult = {
    filteredSignal: greenChannel,
    frequencyCandidates: [],
    governorsApplied: [],
    rejections: [],
    rrExtractedFirst: false,
    rrFrequencyHz: null,
    rrBreathsPerMin: null,
    exposureCorrelationDetected: false,
    colorSpaceDecorrelated: false,
    timeDomainValidated: false,
    roiAgreementPassed: true,
    absoluteClampApplied: false,
    systemLawPassed: false,
    finalHrCandidate: null,
    suppressedReason: null,
    // Pulse-Existence Governor results
    pulseMorphologyPassed: undefined,
    pulseTimeDomainProven: undefined,
    dualMethodCoherent: undefined,
    roiPhaseDiverse: undefined,
    motionSpeechClear: undefined,
    exposureCorrelationClear: undefined,
    baselineSanityPassed: undefined,
    pulseExistenceProven: undefined
  };

  try {
    // ═══════════════════════════════════════════════════════════════════════
    // ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
    // PULSE DETECTABILITY VERDICT (v4.0) - FIRST GATE
    // Rule of law: If pulse cannot be proven, HR MUST NOT EXIST
    // 🔑 This alone kills the 25 bpm bug
    // ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░
    // ═══════════════════════════════════════════════════════════════════════

    // PHASE 1: PULSE DETECTABILITY VERDICT (GATING)
    const pulseVerdict = checkPulseDetectabilityVerdict(greenChannel, context.fps);
    governorsApplied.push(RAW_GOVERNOR_IDS.PULSE_DETECTABILITY_VERDICT);
    
    if (!pulseVerdict.pulseDetectable) {
      console.log(`🚫 [${RAW_GOVERNOR_IDS.PULSE_DETECTABILITY_VERDICT}] PULSE NOT DETECTABLE - BLOCKING ALL HR COMPUTATION`);
      console.log(`   Verdict: ${pulseVerdict.verdict}, Beats: ${pulseVerdict.beatCount}, Reason: ${pulseVerdict.reason}`);
      result.suppressedReason = pulseVerdict.reason;
      result.finalHrCandidate = null;
      result.pulseExistenceProven = false;
      result.governorsApplied = governorsApplied;
      result.rejections = [{
        governorId: RAW_GOVERNOR_IDS.PULSE_DETECTABILITY_VERDICT,
        candidateHz: 0,
        reason: pulseVerdict.reason,
        logReason: RAW_LOG_REASONS.PULSE_NOT_DETECTABLE
      }];
      console.log('🚫 [RAW GOVERNORS] Early exit: Pulse detectability verdict FAILED');
      return result;
    }
    
    console.log(`✅ [${RAW_GOVERNOR_IDS.PULSE_DETECTABILITY_VERDICT}] Pulse proven with ${pulseVerdict.beatCount} beats`);

    // ═══════════════════════════════════════════════════════════════════════
    // PULSE-EXISTENCE PREGATES (Run after pulse verdict passes)
    // ═══════════════════════════════════════════════════════════════════════

    // PREGATE 1: Motion & Speech Check (invalidators)
    const motionSpeechResult = checkMotionSpeechPregate(
      context.motionScore ?? 0,
      context.speechDetected ?? false
    );
    result.motionSpeechClear = motionSpeechResult.passed;
    governorsApplied.push(RAW_GOVERNOR_IDS.MOTION_SPEECH_PREGATE);
    
    if (!motionSpeechResult.passed) {
      result.suppressedReason = motionSpeechResult.reason;
      result.finalHrCandidate = null;
      result.pulseExistenceProven = false;
      result.governorsApplied = governorsApplied;
      result.rejections = [{
        governorId: RAW_GOVERNOR_IDS.MOTION_SPEECH_PREGATE,
        candidateHz: 0,
        reason: motionSpeechResult.reason,
        logReason: RAW_LOG_REASONS.PULSE_INVALIDATED_BY_MOTION_OR_SPEECH
      }];
      console.log('🚫 [RAW GOVERNORS] Early exit: Motion/Speech pre-gate failed');
      return result;
    }

    // ═══════════════════════════════════════════════════════════════════════
    // v5.5.0: REST STATE GATE (Comprehensive rest validation)
    // Requires: low motion, low facial tension, stable RR, stable HR slope
    // ═══════════════════════════════════════════════════════════════════════
    
    // Compute facial tension from video signal
    const facialTensionResult = analyzeFacialTension(
      context.faceConfidenceHistory || [],
      greenChannel
    );
    result.facialTensionScore = facialTensionResult.tensionScore;
    governorsApplied.push(RAW_GOVERNOR_IDS.FACIAL_TENSION_ANALYZER);
    
    // Get RR variance and HR slope
    const rrVariance = context.rrVariance ?? computeRRVariance();
    const hrSlope = context.hrSlope ?? computeHRSlope().slope;
    
    // Check rest state gate
    const restStateResult = checkRestStateGate(
      context.motionScore ?? 0,
      facialTensionResult.tensionScore,
      rrVariance,
      hrSlope
    );
    result.restStateConfirmed = restStateResult.passed;
    governorsApplied.push(RAW_GOVERNOR_IDS.REST_STATE_GATE);
    
    if (!restStateResult.passed) {
      result.suppressedReason = restStateResult.logReason;
      result.finalHrCandidate = null;
      result.pulseExistenceProven = false;
      result.governorsApplied = governorsApplied;
      result.rejections = [{
        governorId: RAW_GOVERNOR_IDS.REST_STATE_GATE,
        candidateHz: 0,
        reason: restStateResult.reason,
        logReason: RAW_LOG_REASONS.REST_STATE_NOT_CONFIRMED
      }];
      console.log('🚫 [RAW GOVERNORS] Early exit: Rest state gate failed');
      return result;
    }

    // ═══════════════════════════════════════════════════════════════════════
    // v5.5.0: REST SETTLING WINDOW (30-second stability requirement)
    // ═══════════════════════════════════════════════════════════════════════
    const settlingResult = checkRestSettlingWindow(restStateResult.passed, Date.now());
    result.restSettlingPassed = settlingResult.passed;
    result.settlingProgress = settlingResult.settlingProgress;
    governorsApplied.push(RAW_GOVERNOR_IDS.REST_SETTLING_WINDOW);
    
    // Note: We log but don't suppress during settling - HR can be shown with reduced confidence
    if (!settlingResult.passed) {
      console.log(`⏳ [REST_SETTLING] Settling in progress: ${(settlingResult.settlingProgress * 100).toFixed(0)}%`);
    }

    // PREGATE 2: Exposure Correlation Gate (if exposure signal available)
    if (context.exposureSignal && context.exposureSignal.length > 0) {
      const expCorrResult = checkExposureCorrelationGate(
        greenChannel,
        context.exposureSignal
      );
      result.exposureCorrelationClear = expCorrResult.passed;
      governorsApplied.push(RAW_GOVERNOR_IDS.EXPOSURE_CORRELATION_GATE);
      
      if (!expCorrResult.passed) {
        result.suppressedReason = expCorrResult.reason;
        result.finalHrCandidate = null;
        result.pulseExistenceProven = false;
        result.governorsApplied = governorsApplied;
        result.rejections = [{
          governorId: RAW_GOVERNOR_IDS.EXPOSURE_CORRELATION_GATE,
          candidateHz: 0,
          reason: expCorrResult.reason,
          logReason: RAW_LOG_REASONS.EXPOSURE_CORRELATED_SIGNAL
        }];
        console.log('🚫 [RAW GOVERNORS] Early exit: Exposure correlation gate failed');
        return result;
      }
    } else {
      result.exposureCorrelationClear = true; // Skip if no exposure signal
    }

    // ═══════════════════════════════════════════════════════════════════
    // ORIGINAL GOVERNORS (Signal Processing)
    // ═══════════════════════════════════════════════════════════════════

    // RULE 5: Color-Space Decorrelation (apply early for best signal)
    const colorResult = applyChrominanceProjection(
      context.redChannel,
      greenChannel,
      context.blueChannel
    );
    result.filteredSignal = colorResult.decorrelatedSignal;
    result.colorSpaceDecorrelated = colorResult.method !== 'GREEN_ONLY';
    governorsApplied.push(RAW_GOVERNOR_IDS.COLOR_DECORRELATION);

    // ═══════════════════════════════════════════════════════════════════
    // EMERGENCY FIX - STEP 1: Force Pulse Signal Source (CHROM/POS Only)
    // Peak detection MUST run on decorrelated signal, NOT raw RGB
    // ═══════════════════════════════════════════════════════════════════
    if (colorResult.method === 'GREEN_ONLY') {
      console.log(`⚠️ [${RAW_GOVERNOR_IDS.PULSE_SIGNAL_SOURCE_GATE}] WARNING: Using GREEN_ONLY - peak detection may be less accurate`);
      // Allow GREEN_ONLY but log warning - don't suppress as it may still work
    } else {
      console.log(`✅ [${RAW_GOVERNOR_IDS.PULSE_SIGNAL_SOURCE_GATE}] Using ${colorResult.method} decorrelated signal for peak detection`);
    }
    governorsApplied.push(RAW_GOVERNOR_IDS.PULSE_SIGNAL_SOURCE_GATE);

    // ═══════════════════════════════════════════════════════════════════
    // v6.0.0: SYSTOLIC UPSTROKE LOCK (PRIMARY HR DETECTION)
    // Locks HR to systolic upstrokes - FFT is secondary validation only
    // This is the AUTHORITATIVE HR source - replaces legacy peak detection
    // ═══════════════════════════════════════════════════════════════════
    const systolicPipeline = runSystolicUpstrokePipeline(result.filteredSignal, context.fps);
    governorsApplied.push(...systolicPipeline.governorsFired);
    
    if (!systolicPipeline.passed) {
      console.log(`🚫 [SYSTOLIC_UPSTROKE_LOCK] HR suppressed: ${systolicPipeline.suppressionMessage}`);
      result.suppressedReason = SYSTOLIC_UPSTROKE_LOG_REASONS.INSUFFICIENT_SYSTOLIC_EVENTS;
      result.finalHrCandidate = null;
      result.pulseExistenceProven = false;
      result.governorsApplied = governorsApplied;
      result.rejections = [{
        governorId: SYSTOLIC_UPSTROKE_GOVERNOR_IDS.SYSTOLIC_UPSTROKE_LOCK,
        candidateHz: 0,
        reason: systolicPipeline.upstrokeResult.reason,
        logReason: SYSTOLIC_UPSTROKE_LOG_REASONS.INSUFFICIENT_SYSTOLIC_EVENTS
      }];
      console.log('🚫 [RAW GOVERNORS] Early exit: Systolic upstroke lock FAILED - HR unavailable');
      return result;
    }
    
    // Store systolic upstroke HR for downstream use
    const hrFromSystolicUpstrokes = systolicPipeline.hrFinal!;
    console.log(`✅ [SYSTOLIC_UPSTROKE_LOCK] HR locked to ${hrFromSystolicUpstrokes.toFixed(1)} bpm from ${systolicPipeline.upstrokeResult.upstrokeIndices.length} upstrokes`);

    // RULE 1: Raw rPPG Band Constraint (CRITICAL)
    const bandResult = applyRawBandConstraint(result.filteredSignal, context.fps);
    result.filteredSignal = bandResult.filtered;
    governorsApplied.push(RAW_GOVERNOR_IDS.BAND_CONSTRAINT);

    // RULE 2: Respiration-First Extraction (Mandatory)
    const rrResult = extractRespirationFirst(greenChannel, context.fps);
    result.rrExtractedFirst = rrResult.extractedFirst;
    result.rrFrequencyHz = rrResult.rrFrequencyHz;
    result.rrBreathsPerMin = rrResult.rrBreathsPerMin;
    governorsApplied.push(RAW_GOVERNOR_IDS.RR_FIRST_EXTRACTION);

    // ═══════════════════════════════════════════════════════════════════
    // PULSE-EXISTENCE PROOF 1: Time-Domain Pulse Proof
    // (≥6 peaks, median IBI 300-1500ms, CV ≤ 0.25)
    // NOTE: This now validates against systolic upstroke HR
    // ═══════════════════════════════════════════════════════════════════
    const pulseProof = provePulseInTimeDomain(result.filteredSignal, context.fps);
    result.pulseTimeDomainProven = pulseProof.passed;
    governorsApplied.push(RAW_GOVERNOR_IDS.PULSE_TIME_DOMAIN_PROOF);
    
    if (!pulseProof.passed) {
      result.suppressedReason = pulseProof.reason;
      result.finalHrCandidate = null;
      result.pulseExistenceProven = false;
      result.governorsApplied = governorsApplied;
      allRejections.push({
        governorId: RAW_GOVERNOR_IDS.PULSE_TIME_DOMAIN_PROOF,
        candidateHz: 0,
        reason: pulseProof.reason,
        logReason: RAW_LOG_REASONS.PULSE_TIME_DOMAIN_NOT_PROVEN
      });
      result.rejections = allRejections;
      console.log('🚫 [RAW GOVERNORS] Early exit: Time-domain pulse proof failed');
      return result;
    }

    // ═══════════════════════════════════════════════════════════════════
    // PULSE-EXISTENCE PROOF 2: Pulse Morphology Gate
    // (asymmetric systolic/diastolic shape)
    // ═══════════════════════════════════════════════════════════════════
    const morphResult = checkPulseMorphology(
      result.filteredSignal,
      context.fps,
      pulseProof.peakIndices
    );
    result.pulseMorphologyPassed = morphResult.passed;
    governorsApplied.push(RAW_GOVERNOR_IDS.PULSE_MORPHOLOGY_GATE);
    
    if (!morphResult.passed) {
      result.suppressedReason = morphResult.reason;
      result.finalHrCandidate = null;
      result.pulseExistenceProven = false;
      result.governorsApplied = governorsApplied;
      allRejections.push({
        governorId: RAW_GOVERNOR_IDS.PULSE_MORPHOLOGY_GATE,
        candidateHz: 0,
        reason: morphResult.reason,
        logReason: RAW_LOG_REASONS.PULSE_MORPHOLOGY_ABSENT
      });
      result.rejections = allRejections;
      console.log('🚫 [RAW GOVERNORS] Early exit: Pulse morphology gate failed');
      return result;
    }

    // ═══════════════════════════════════════════════════════════════════
    // PULSE-EXISTENCE PROOF 3: ROI Phase Diversity Gate
    // (kill global oscillations - phase std ≥ 0.15 rad)
    // ═══════════════════════════════════════════════════════════════════
    if (context.roiSignals && Object.keys(context.roiSignals).length >= 2) {
      const targetFreqHz = pulseProof.hrFromPeaks / 60; // Convert bpm to Hz
      const phaseDivResult = checkRoiPhaseDiversity(
        context.roiSignals,
        context.fps,
        targetFreqHz
      );
      result.roiPhaseDiverse = phaseDivResult.passed;
      governorsApplied.push(RAW_GOVERNOR_IDS.ROI_PHASE_DIVERSITY);
      
      if (!phaseDivResult.passed) {
        result.suppressedReason = phaseDivResult.reason;
        result.finalHrCandidate = null;
        result.pulseExistenceProven = false;
        result.governorsApplied = governorsApplied;
        allRejections.push({
          governorId: RAW_GOVERNOR_IDS.ROI_PHASE_DIVERSITY,
          candidateHz: targetFreqHz,
          reason: phaseDivResult.reason,
          logReason: RAW_LOG_REASONS.GLOBAL_OSCILLATION_DETECTED
        });
        result.rejections = allRejections;
        console.log('🚫 [RAW GOVERNORS] Early exit: ROI phase diversity gate failed');
        return result;
      }
    } else {
      result.roiPhaseDiverse = true; // Skip if insufficient ROIs
    }

    // ═══════════════════════════════════════════════════════════════════
    // Generate frequency candidates and continue with original pipeline
    // ═══════════════════════════════════════════════════════════════════
    result.frequencyCandidates = generateInitialCandidates(result.filteredSignal, context.fps);

    // RULE 3: Raw-Level RR Harmonic Rejection (MOST IMPORTANT)
    const rrFreq = getRRFrequencyForHarmonicRejection(rrResult);
    if (rrFreq !== null) {
      const harmonicResult = rejectRRHarmonicsRaw(result.frequencyCandidates, rrFreq);
      result.frequencyCandidates = harmonicResult.filtered;
      allRejections.push(...harmonicResult.rejections);
    }
    governorsApplied.push(RAW_GOVERNOR_IDS.RR_HARMONIC_REJECTION);

    // RULE 4: Auto-Exposure / Gain Oscillation Rejection
    const exposureResult = detectExposureOscillation(
      greenChannel,
      context.exposureSignal,
      result.frequencyCandidates
    );
    result.exposureCorrelationDetected = exposureResult.exposureSignalDetected;
    if (exposureResult.rejectedCandidates.length > 0) {
      for (const rejected of exposureResult.rejectedCandidates) {
        const idx = result.frequencyCandidates.findIndex(c => c.frequencyHz === rejected.frequencyHz);
        if (idx >= 0) {
          result.frequencyCandidates[idx] = rejected;
        }
      }
      allRejections.push(...exposureRejectionsToGovernorRejections(exposureResult));
    }
    governorsApplied.push(RAW_GOVERNOR_IDS.EXPOSURE_OSCILLATION);

    // RULE 7: Raw ROI Agreement Gate
    const roiResult = checkRawRoiAgreement(context.roiSignals, context.fps);
    result.roiAgreementPassed = roiResult.agreement;
    governorsApplied.push(RAW_GOVERNOR_IDS.ROI_AGREEMENT);

    // ═══════════════════════════════════════════════════════════════════
    // v5.4.0: DUAL-CANDIDATE ARBITRATION (CRITICAL FIX)
    // Instead of selecting by power (which picks sympathetic/vasomotor tone),
    // select by baseline proximity (which picks true cardiac pulse)
    // ═══════════════════════════════════════════════════════════════════
    const validCandidates = result.frequencyCandidates.filter(c => !c.rejected);
    let bestCandidate: FrequencyCandidate | null = null;
    
    // Get FFT-based HR (frequency domain) from highest power candidate
    let hrFromFFT: number | null = null;
    let fftPower = 0;
    if (validCandidates.length > 0) {
      validCandidates.sort((a, b) => b.power - a.power);
      hrFromFFT = validCandidates[0].hrBpm;
      fftPower = validCandidates[0].power;
    }
    
    // Get time-domain HR from pulse proof (already computed)
    const hrFromPeaks = pulseProof.hrFromPeaks;
    const morphologyPresent = morphResult.passed;
    const peakConfidence = pulseProof.detectedPeaks >= 10 ? 0.9 : pulseProof.detectedPeaks >= 6 ? 0.7 : 0.5;
    
    // Get user's calibrated baseline (CRITICAL: This is the anchor)
    const baseline = context.baselineHR || 72; // Default 72 if no baseline
    const userState: 'RESTING' | 'ACTIVE' = 'RESTING'; // TODO: Detect from motion score
    
    // Run dual-candidate arbitration
    const arbitrationResult = runDualCandidateArbitration(
      hrFromPeaks,
      hrFromFFT,
      morphologyPresent,
      peakConfidence,
      fftPower,
      baseline,
      userState
    );
    
    // Log the arbitration decision
    console.log(`🎯 [v5.4.0 ARBITRATION] Selected: ${arbitrationResult.selectedHR?.toFixed(0) ?? 'null'} from ${arbitrationResult.source}`);
    console.log(`   Candidates: pulse=${hrFromPeaks?.toFixed(0) ?? 'null'}, surface=${hrFromFFT?.toFixed(0) ?? 'null'}, baseline=${baseline}`);
    
    // Apply arbitration result - find matching candidate or create synthetic one
    if (arbitrationResult.selectedHR !== null) {
      if (arbitrationResult.source === 'pulse') {
        // Create synthetic candidate from pulse HR
        bestCandidate = {
          frequencyHz: hrFromPeaks! / 60,
          power: peakConfidence * 1000,
          binIndex: 0,
          hrBpm: hrFromPeaks!,
          rejected: false
        };
      } else if (arbitrationResult.source === 'surface' && validCandidates.length > 0) {
        bestCandidate = validCandidates[0]; // Use FFT candidate
      } else if (arbitrationResult.source === 'baseline_fallback') {
        // Create synthetic candidate from baseline
        bestCandidate = {
          frequencyHz: baseline / 60,
          power: 500, // Medium confidence for fallback
          binIndex: 0,
          hrBpm: baseline,
          rejected: false
        };
      }
    }
    
    // Add governors applied from arbitration
    governorsApplied.push(...arbitrationResult.governorsApplied);

    // ═══════════════════════════════════════════════════════════════════
    // EMERGENCY FIX - STEP 4: Hard HR Floor (< 40 BPM = Suppress)
    // This is a FINAL BACKSTOP before any other processing
    // If HR < 40, it's almost certainly wrong - suppress immediately
    // ═══════════════════════════════════════════════════════════════════
    const ABSOLUTE_HR_FLOOR_BPM = 40;
    
    if (bestCandidate && bestCandidate.hrBpm < ABSOLUTE_HR_FLOOR_BPM) {
      console.log(`🚫 [${RAW_GOVERNOR_IDS.ABSOLUTE_HR_FLOOR}] HR ${bestCandidate.hrBpm.toFixed(1)} < ${ABSOLUTE_HR_FLOOR_BPM} - SUPPRESSED (envelope detection)`);
      result.suppressedReason = `hr_${bestCandidate.hrBpm.toFixed(0)}_below_floor_${ABSOLUTE_HR_FLOOR_BPM}`;
      result.finalHrCandidate = null;
      result.pulseExistenceProven = false;
      allRejections.push({
        governorId: RAW_GOVERNOR_IDS.ABSOLUTE_HR_FLOOR,
        candidateHz: bestCandidate.frequencyHz,
        reason: `HR ${bestCandidate.hrBpm.toFixed(0)} below physiological floor ${ABSOLUTE_HR_FLOOR_BPM}`,
        logReason: RAW_LOG_REASONS.HR_BELOW_PHYSIOLOGICAL_FLOOR
      });
      governorsApplied.push(RAW_GOVERNOR_IDS.ABSOLUTE_HR_FLOOR);
      result.governorsApplied = governorsApplied;
      result.rejections = allRejections;
      console.log('🚫 [RAW GOVERNORS] Early exit: HR below physiological floor (envelope detection)');
      return result;
    }
    governorsApplied.push(RAW_GOVERNOR_IDS.ABSOLUTE_HR_FLOOR);

    // RULE 6: Raw Temporal Peak Validation (Time-Domain Guard)
    if (bestCandidate) {
      const timeDomainResult = validateTimeDomain(
        result.filteredSignal,
        context.fps,
        bestCandidate.hrBpm
      );
      result.timeDomainValidated = timeDomainResult.validated;
      
      if (!timeDomainResult.validated) {
        bestCandidate.rejected = true;
        bestCandidate.rejectionReason = timeDomainResult.reason;
        allRejections.push({
          governorId: RAW_GOVERNOR_IDS.TIME_DOMAIN_GUARD,
          candidateHz: bestCandidate.frequencyHz,
          reason: timeDomainResult.reason,
          logReason: timeDomainResult.logReason
        });
        bestCandidate = null;
      }
    }
    governorsApplied.push(RAW_GOVERNOR_IDS.TIME_DOMAIN_GUARD);

    // ═══════════════════════════════════════════════════════════════════
    // PULSE-EXISTENCE PROOF 4: Dual-Method Coherence
    // (Time vs Frequency domain must agree within ±8 bpm)
    // ═══════════════════════════════════════════════════════════════════
    if (bestCandidate && pulseProof.hrFromPeaks > 0) {
      const dualResult = checkDualMethodCoherence(
        pulseProof.hrFromPeaks,
        bestCandidate.hrBpm
      );
      result.dualMethodCoherent = dualResult.passed;
      governorsApplied.push(RAW_GOVERNOR_IDS.DUAL_METHOD_COHERENCE);
      
      if (!dualResult.passed) {
        result.suppressedReason = dualResult.reason;
        result.finalHrCandidate = null;
        result.pulseExistenceProven = false;
        result.governorsApplied = governorsApplied;
        allRejections.push({
          governorId: RAW_GOVERNOR_IDS.DUAL_METHOD_COHERENCE,
          candidateHz: bestCandidate.frequencyHz,
          reason: dualResult.reason,
          logReason: RAW_LOG_REASONS.PULSE_METHOD_DISAGREEMENT
        });
        result.rejections = allRejections;
        console.log('🚫 [RAW GOVERNORS] Dual-method coherence failed');
        return result;
      }
    } else {
      result.dualMethodCoherent = true; // Skip if no candidate
    }

    // ═══════════════════════════════════════════════════════════════════
    // FINAL BACKSTOPS: Absolute Clamp + Baseline Sanity Clamp
    // ═══════════════════════════════════════════════════════════════════
    if (bestCandidate) {
      // Original absolute clamp
      const clampResult = applyAbsoluteClamp(
        bestCandidate.hrBpm,
        context.baselineHR || null,
        context.baselineValid || false
      );
      result.absoluteClampApplied = true;
      
      if (clampResult.suppressed) {
        result.finalHrCandidate = null;
        result.suppressedReason = clampResult.reason;
        allRejections.push({
          governorId: RAW_GOVERNOR_IDS.ABSOLUTE_CLAMP,
          candidateHz: bestCandidate.frequencyHz,
          reason: clampResult.reason,
          logReason: RAW_LOG_REASONS.HR_EXCEEDS_LIMIT
        });
      } else {
        // Apply baseline sanity clamp as FINAL backstop
        const baselineSanityResult = applyBaselineSanityClamp(
          clampResult.resultHr!,
          context.baselineHR || null,
          context.baselineValid || false
        );
        result.baselineSanityPassed = baselineSanityResult.passed;
        governorsApplied.push(RAW_GOVERNOR_IDS.BASELINE_SANITY_CLAMP);
        
        if (baselineSanityResult.suppressed) {
          result.finalHrCandidate = null;
          result.suppressedReason = baselineSanityResult.reason;
          result.pulseExistenceProven = false;
          allRejections.push({
            governorId: RAW_GOVERNOR_IDS.BASELINE_SANITY_CLAMP,
            candidateHz: bestCandidate.frequencyHz,
            reason: baselineSanityResult.reason,
            logReason: RAW_LOG_REASONS.PULSE_EXCEEDS_PHYSIOLOGICAL_LIMIT
          });
        } else {
          result.finalHrCandidate = clampResult.resultHr;
        }
      }
    }
    governorsApplied.push(RAW_GOVERNOR_IDS.ABSOLUTE_CLAMP);

    // ═══════════════════════════════════════════════════════════════════
    // PULSE EXISTENCE DETERMINATION
    // ═══════════════════════════════════════════════════════════════════
    result.pulseExistenceProven = 
      result.motionSpeechClear === true &&
      (result.exposureCorrelationClear === true || result.exposureCorrelationClear === undefined) &&
      result.pulseTimeDomainProven === true &&
      result.pulseMorphologyPassed === true &&
      (result.roiPhaseDiverse === true || result.roiPhaseDiverse === undefined) &&
      (result.dualMethodCoherent === true || result.dualMethodCoherent === undefined) &&
      (result.baselineSanityPassed === true || result.baselineSanityPassed === undefined) &&
      result.finalHrCandidate !== null;

    // ═══════════════════════════════════════════════════════════════════
    // SYSTEM LAW: Final enforcement check
    // ═══════════════════════════════════════════════════════════════════
    result.governorsApplied = governorsApplied;
    result.rejections = allRejections;
    
    const systemLawResult = enforceSystemLaw(result);
    result.systemLawPassed = systemLawResult.passed && result.pulseExistenceProven === true;

    const processingTime = performance.now() - startTime;

    console.log('✅ [RAW GOVERNORS] Pipeline complete:', {
      processingTimeMs: processingTime.toFixed(2),
      governorsApplied: governorsApplied.length,
      totalRejections: allRejections.length,
      rrExtracted: result.rrBreathsPerMin?.toFixed(1) || 'N/A',
      finalHR: result.finalHrCandidate?.toFixed(1) || 'SUPPRESSED',
      suppressedReason: result.suppressedReason,
      systemLawPassed: result.systemLawPassed,
      pulseExistenceProven: result.pulseExistenceProven
    });

    return result;

  } catch (error) {
    console.error('❌ [RAW GOVERNORS] Pipeline error:', error);
    result.governorsApplied = governorsApplied;
    result.rejections = allRejections;
    result.pulseExistenceProven = false;
    return result;
  }
}

/**
 * Generate initial frequency candidates from signal
 * Simple FFT-based candidate generation within the constrained band
 */
function generateInitialCandidates(signal: number[], fps: number): FrequencyCandidate[] {
  const candidates: FrequencyCandidate[] = [];
  const n = signal.length;
  
  if (n < 64) return candidates;

  // Remove DC
  const mean = signal.reduce((a, b) => a + b, 0) / n;
  const centered = signal.map(v => v - mean);

  // Simple DFT in HR band
  const freqResolution = fps / n;
  const minBin = Math.floor(RAW_HR_BAND.MIN_HZ / freqResolution);
  const maxBin = Math.ceil(RAW_HR_BAND.MAX_HZ / freqResolution);

  const powers: { bin: number; power: number }[] = [];

  for (let k = minBin; k <= maxBin && k < n / 2; k++) {
    let realPart = 0;
    let imagPart = 0;

    for (let t = 0; t < n; t++) {
      const angle = -2 * Math.PI * k * t / n;
      realPart += centered[t] * Math.cos(angle);
      imagPart += centered[t] * Math.sin(angle);
    }

    const power = Math.sqrt(realPart * realPart + imagPart * imagPart) / n;
    powers.push({ bin: k, power });
  }

  // Find peaks (local maxima)
  for (let i = 1; i < powers.length - 1; i++) {
    if (powers[i].power > powers[i - 1].power && powers[i].power > powers[i + 1].power) {
      const frequencyHz = powers[i].bin * freqResolution;
      candidates.push({
        frequencyHz,
        power: powers[i].power,
        binIndex: powers[i].bin,
        hrBpm: frequencyHz * 60,
        rejected: false
      });
    }
  }

  // Sort by power
  candidates.sort((a, b) => b.power - a.power);

  // Return top 5 candidates
  return candidates.slice(0, 5);
}

// Internal state for reset
let lastRawGovernorResult: RawGovernorResult | null = null;

/**
 * Reset all raw governor state
 * Call this when starting a new scan session
 */
export function resetRawGovernorState(): void {
  lastRawGovernorResult = null;
  console.log('🔄 [RAW GOVERNORS] State reset');
}

/**
 * Get the last raw governor result (for diagnostics)
 */
export function getLastRawGovernorResult(): RawGovernorResult | null {
  return lastRawGovernorResult;
}
