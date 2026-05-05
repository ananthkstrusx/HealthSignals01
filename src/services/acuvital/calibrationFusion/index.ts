/**
 * VitalFusion Calibration Module - Main Entry Point
 * Provides unified exports for all calibration services
 */

// Export types first (without CalibrationState to avoid conflict)
export { 
  type TimeOfDay,
  type HydrationLevel,
  type StressLevel,
  type ExerciseIntensity,
  type ContextProfile,
  type ExtendedContextProfile,
  type CalibrationAnchor,
  type LabValue,
  type CalibrationResult,
  type ContextFactors,
  processPrediction,
  markFaceDataDeleted,
  processLabUpload,
} from './types';

// Export CalibrationState interface from types (as a type)
export type { CalibrationState } from './types';

// Export state types
export * from './stateTypes';
export * from './calibrationStateMachine';
export * from './personalizationEngine';
export * from './unifiedCalibrationLoader';
export * from './unifiedCalibrationFusion';
export * from './deviationDetector';
export * from './labBaselineReconciler';
export * from './labTrendAnalyzer';
export * from './qualityGating';
export * from './baselineEngine';
export * from './blendingEngine';
export * from './resetEngine';
export * from './consistencyGatingService';
export * from './auditService';
export * from './platformCalibration';
