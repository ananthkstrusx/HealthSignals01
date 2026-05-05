/**
 * Neuro Fall Risk Cues Module
 * 
 * Predictive, camera-based fall risk screening system.
 * NOT fall detection. NOT diagnosis. Screening only.
 * 
 * @module neuroFallRiskCues
 */

// ═══════════════════════════════════════════════════════════════════════════
// MAIN EXPORTS
// ═══════════════════════════════════════════════════════════════════════════

export { NeuroFallRiskOrchestrator, type NeuroFallRiskOutput } from './NeuroFallRiskOrchestrator';

// ═══════════════════════════════════════════════════════════════════════════
// TYPE EXPORTS
// ═══════════════════════════════════════════════════════════════════════════

export type {
  CameraSource,
  CameraWeighting,
  FallRiskBand,
  MotorBaselineSignature,
  NeuroMotorDeviations,
  TemporalAccumulationState,
  PhysiologySupportResult,
  FallRiskExplanation,
  NeuroFallRiskCue,
  SuppressionContext,
  FallRiskMessaging,
  CameraAnalyticsResult,
  FallRiskInput,
  QARegressionTest,
} from './types';

export { FALL_RISK_GOVERNOR_IDS } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CAMERA REGISTRY EXPORTS
// ═══════════════════════════════════════════════════════════════════════════

export {
  CAMERA_WEIGHTING,
  ALLOWED_CAMERA_SOURCES,
  getWeightFactor,
  getLongitudinalWeight,
  getPerEventPrecision,
  validateCameraSource,
  getCameraWeightingInfo,
} from './cameraRegistry';

// ═══════════════════════════════════════════════════════════════════════════
// ENGINE EXPORTS
// ═══════════════════════════════════════════════════════════════════════════

export { MotorBaselineEngine } from './motorBaselineEngine';
export { DeviationSignalExtractor } from './deviationSignalExtractor';
export { TemporalAccumulationEngine } from './temporalAccumulationEngine';
export { RiskBandComputer } from './riskBandComputer';
export { SuppressionGuard, type SuppressionResult } from './suppressionGuard';
export { PhysiologySupport } from './physiologySupport';

// ═══════════════════════════════════════════════════════════════════════════
// MESSAGING EXPORTS
// ═══════════════════════════════════════════════════════════════════════════

export {
  FALL_RISK_MESSAGES,
  getMessaging,
  getDetailedStaffMessage,
  getDetailedUserMessage,
  validateMessageSafety,
} from './messagingEngine';

// ═══════════════════════════════════════════════════════════════════════════
// QA EXPORTS
// ═══════════════════════════════════════════════════════════════════════════

export {
  QA_REGRESSION_TESTS,
  runQARegressionTests,
  type QATestResult,
} from './qaRegressionTests';
