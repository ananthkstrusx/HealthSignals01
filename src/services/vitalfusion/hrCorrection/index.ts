/**
 * HR Correction Module - Main Export
 * Comprehensive heart rate estimation with all correction features
 * Including post-processing modules for underestimation correction
 */

// Types
export type {
  HRRawWaveform,
  HRFFTEstimate,
  HRPeakEstimate,
  HRFinalEstimate,
  HRCalibrationProfile,
  HRCorrectionResult,
  HRDiagnostics,
  HRCorrectionConfig
} from './types';

// Main Engine
export {
  HRCorrectionEngine,
  getHRCorrectionEngine,
  destroyHRCorrectionEngine,
  estimateHeartRate,
  type HRCorrectionConfigExtended
} from './hrCorrectionEngine';

// Sub-modules for direct access
export { extractGreenChannelPPG } from './greenChannelExtractor';
export { computeFFTHeartRate, getLastResolutionResult } from './fftAnalyzer';
export { detectHeartRatePeaks } from './peakDetector';
export {
  getCalibrationProfile,
  applyCalibration,
  updateCalibration,
  resetCalibration,
  getCalibrationStats,
  computeFinalEstimate
} from './calibrationLayer';

// Fundamental Frequency Resolver (sub-harmonic collapse fix)
export {
  resolveFundamentalFrequency,
  resetFundamentalFrequencyState,
  type FundamentalFrequencyResult,
  type HRCandidate
} from './fundamentalFrequencyResolver';

// Post-processing modules (background correction) - EMERGENCY FIX
export {
  applyHRPostProcessing,
  getCorrectionLogs,
  getCorrectionStats,
  resetPostProcessingState,
  setHRCorrectionEnabled,
  isHRCorrectionEnabled,
  getUnifiedHR,
  setUnifiedHR,
  type HRPostProcessingResult,
  type HRPostProcessingConfig,
  type HRCorrectionLog
} from './postProcessing';

// Baseline Sanity Clamp (final backstop - exported directly)
export {
  applyBaselineSanityClamp,
  MAX_BASELINE_DEVIATION_BPM,
  type BaselineSanityClampResult
} from './rawGovernors/baselineSanityClamp';

// Device-Tier Classifier (Section C)
export {
  classifyDeviceTier,
  getDeviceTierConfig,
  getCurrentDeviceTierContext,
  updateDeviceTierFromCamera,
  resetDeviceTier,
  DEVICE_TIER_THRESHOLDS,
  DEVICE_TIER_LOG_REASONS,
  type DeviceTier,
  type DeviceTierConfig
} from './deviceTierClassifier';

// Arrhythmia Suppression Gate (Section E)
export {
  checkArrhythmiaLikeSuppression,
  calculateIBIsFromPeaks,
  ARRHYTHMIA_SUPPRESSION_THRESHOLDS,
  ARRHYTHMIA_USER_MESSAGE,
  type ArrhythmiaSuppressionResult
} from './rawGovernors/arrhythmiaSuppressionGate';

// Raw rPPG HR Correction Governors (pre-FFT/pre-estimation layer)
export {
  applyRawGovernors,
  resetRawGovernorState,
  RAW_HR_BAND,
  RAW_GOVERNOR_IDS,
  RAW_LOG_REASONS,
  RAW_RPPG_SYSTEM_LAW_EXTENDED,
  type RawGovernorContext,
  type RawGovernorResult,
  type FrequencyCandidate,
  type GovernorRejection
} from './rawGovernors';

// Pulse Detectability Verdict (v4.0) - Kills 25 bpm bug
export {
  runPulseVerdictPipeline,
  checkPulseDetectabilityVerdict,
  computeBeatCountingHR,
  checkPhysiologicalBounds,
  checkFrequencyValidation,
  checkBaselineConsistency,
  getDisplayLogic,
  qaValidateNoLowHRRegression,
  PULSE_DETECTABILITY_CONFIG,
  PULSE_VERDICT_IDS,
  PULSE_VERDICT_LOG_REASONS,
  type PulseDetectabilityVerdictResult,
  type BeatCountingResult,
  type PhysiologicalBoundsResult,
  type FrequencyValidationResult,
  type BaselineConsistencyResult,
  type DisplayLogicResult,
  type PulseVerdictPipelineResult
} from './rawGovernors';

// ════════════════════════════════════════════════════════════════════════
// DUAL-CANDIDATE ARBITRATION (v5.4.0)
// Fixes 93 BPM → ~69 BPM overestimation via baseline-anchored selection
// ════════════════════════════════════════════════════════════════════════
export {
  generateDualCandidates,
  arbitrateByBaseline,
  checkSympatheticDominance,
  enforceFinalRestingSanity,
  runDualCandidateArbitration,
  resetDualCandidateArbitrationState,
  DUAL_CANDIDATE_GOVERNOR_IDS,
  DUAL_CANDIDATE_LOG_REASONS,
  type DualHRCandidates,
  type ArbitrationResult,
  type SympatheticDominanceResult,
  type RestingSanityResult,
  type DualCandidateArbitrationResult
} from './rawGovernors';

// ════════════════════════════════════════════════════════════════════════
// REST STATE GATE & SETTLING WINDOW (v5.5.0)
// Ensures user is in confirmed resting state before accepting HR
// ════════════════════════════════════════════════════════════════════════
export {
  analyzeFacialTension,
  recordFaceConfidence,
  resetFacialTensionState,
  FACIAL_TENSION_THRESHOLDS,
  checkRestStateGate,
  isRestStateValid,
  REST_STATE_THRESHOLDS,
  checkRestSettlingWindow,
  getSettlingProgress,
  resetSettlingWindow,
  REST_SETTLING_CONFIG,
  recordHRForSlope,
  computeHRSlope,
  resetHRSlopeState,
  HR_SLOPE_CONFIG,
  recordRRForVariance,
  computeRRVariance,
  resetRRVarianceState,
  type FacialTensionResult,
  type RestStateGateResult,
  type RestSettlingWindowResult,
  type HRSlopeResult,
  // ════════════════════════════════════════════════════════════════════════
  // SYSTOLIC UPSTROKE LOCK (v6.0.0)
  // Locks HR to systolic upstrokes only - FFT is secondary validation
  // ════════════════════════════════════════════════════════════════════════
  detectSystolicUpstrokes,
  validateFFTSecondary,
  runSystolicUpstrokePipeline,
  bandpassFilter,
  computeFirstDerivative,
  getLastUpstrokeResult,
  resetSystolicUpstrokeState,
  SYSTOLIC_UPSTROKE_CONFIG,
  SYSTOLIC_UPSTROKE_GOVERNOR_IDS,
  SYSTOLIC_UPSTROKE_LOG_REASONS,
  type SystolicUpstrokeResult,
  type FFTSecondaryValidationResult,
  type SystolicUpstrokePipelineResult
} from './rawGovernors';
