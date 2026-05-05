/**
 * VitalFusion Universal Consistency Gating
 * 
 * Ensures all vitals and biomarker outputs reflect true physiological state
 * over time, not transient measurement variability.
 * 
 * Platform-Level Principle:
 * VitalFusion treats scans as part of a continuous physiological timeline,
 * not independent measurements. Temporal consistency is a prerequisite for trust.
 */

// Types
export type {
  DynamicsClass,
  ConsistencyLevel,
  GatingAction,
  ParameterDynamicsConfig,
  ScanConditions,
  ParameterGateResult,
  ConsistencyGateResult,
  ConfidenceHistory,
  StoredScanRecord
} from './types';

export { CONSISTENCY_MESSAGES, REGULATORY_NOTE } from './types';

// Parameter dynamics configuration
export { 
  PARAMETER_DYNAMICS,
  getParameterDynamics,
  normalizeParameterName,
  getParametersByClass
} from './parameterDynamics';

// Consistency gate service
export { 
  ConsistencyGateService,
  consistencyGateService 
} from './consistencyGateService';

// Confidence reinforcement
export {
  reinforceConfidence,
  getConfidenceTrend,
  clearConfidenceHistory,
  getConfidenceHistory,
  calculateSessionConfidence,
  shouldPromptRescan
} from './confidenceReinforcement';
