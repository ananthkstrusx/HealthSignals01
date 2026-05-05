/**
 * Governance Module Index
 * 
 * Central export for the VitalFusion AI Governance Framework.
 * 
 * This framework ensures that all outputs are:
 *   - Consistent for identical inputs
 *   - Repeatable across executions
 *   - Isolated by domain
 *   - Blocked when signal quality or data integrity is insufficient
 * 
 * When requirements are not met, the system must withhold outputs, not estimate or compensate.
 * 
 * @version 1.0.0
 */

// Universal Contract - Types
export type {
  PhysiologicalOutput,
  PhysiologicalOutputWithMeta,
  TimeWindow,
  QualityFlag,
  SourceType,
  DomainType,
  DomainSQI,
} from './universalContract';

// Universal Contract - Values
export {
  ALL_DOMAINS,
  validateContract,
  createFixedTimeWindow,
  createOutput,
  createNullOutput,
} from './universalContract';

// Domain SQI Registry - Types
export type {
  DomainInputs,
  DomainSQIConfig,
} from './domainSqiRegistry';

// Domain SQI Registry - Values
export {
  DOMAIN_SQI_CONFIGS,
  computeDomainSQI,
  validateDomainSQI,
  computeAllDomainsSQI,
  getDomainSQIConfig,
} from './domainSqiRegistry';

// Physiological Bounds - Types
export type {
  ParameterBound,
} from './physiologicalBounds';

// Physiological Bounds - Values
export {
  PHYSIOLOGICAL_BOUNDS,
  getParameterBounds,
  validateBounds,
  validateMultipleBounds,
  isCriticalValue,
  getDomainParameters,
  canDisplayValue,
} from './physiologicalBounds';

// Layer Enforcer - Types
export type {
  LayerEnforcementResult,
  LayerViolation,
  PipelineStep,
} from './layerEnforcer';

// Layer Enforcer - Values
export {
  ProcessingLayer,
  LAYER_NAMES,
  LAYER_ALLOWED_OPERATIONS,
  LAYER_PROHIBITED_OPERATIONS,
  enforceLayer,
  isOperationAllowed,
  getMinimumLayerForOperation,
  validatePipeline,
  createLayerEnforcedOperation,
  logLayerTransition,
} from './layerEnforcer';

// Feature Registry - Types
export type {
  FeatureDefinition,
} from './featureRegistry';

// Feature Registry - Values
export {
  FEATURE_REGISTRY,
  getFeature,
  getFeatureVersion,
  validateFeatureIntegrity,
  getDomainFeatures,
  getAllFeatureIds,
  featureExists,
  validateAllFeatures,
} from './featureRegistry';

// Domain Isolation - Types
export type {
  DomainOutput,
  ConsumptionResult,
} from './domainIsolation';

// Domain Isolation - Values
export {
  CROSS_DOMAIN_CONFIDENCE_THRESHOLDS,
  DOMAIN_DEPENDENCIES,
  canConsumeDomainOutput,
  filterDomainInputs,
  validateRequiredUpstreamInputs,
  createDomainOutput,
  canInfluence,
  getDependentDomains,
} from './domainIsolation';

// Repeatability Validator - Types
export type {
  RepeatabilityTest,
  RepeatabilityResult,
} from './repeatabilityValidator';

// Repeatability Validator - Values
export {
  validateRepeatability,
  enforceRepeatability,
  clearRepeatabilityCache,
  getRepeatabilityStats,
  normalizeInputs,
  validateDeterminism,
} from './repeatabilityValidator';

// Confidence Controller - Types
export type {
  ConfidenceGate,
  ConfidenceGateResult,
} from './confidenceController';

// Confidence Controller - Values
export {
  CONFIDENCE_THRESHOLDS,
  executeConfidenceGate,
  applyConfidenceGating,
  getConfidenceThreshold,
  isDisplayable,
  canPropagate,
  getPassingParameters,
  calculateDomainConfidence,
  createConfidenceAwareOutput,
} from './confidenceController';

// Silence Handler - Types
export type {
  SilenceReason,
  SilentOutput,
} from './silenceHandler';

// Silence Handler - Values
export {
  SILENCE_MESSAGES,
  SILENCE_TECHNICAL_DETAILS,
  REASON_TO_FLAG,
  createSilentOutput,
  createSilentOutputBatch,
  createDomainSilentOutput,
  isSilentOutput,
  hasSilenceReason,
  getSilenceMessage,
  getSilenceTechnicalDetails,
  flagToSilentOutput,
  countSilentOutputs,
  logSilenceEvent,
} from './silenceHandler';

// Governance Orchestrator - Types
export type {
  GovernanceContext,
  GovernanceResult,
  GovernanceViolation,
  GovernanceAuditEntry,
} from './governanceOrchestrator';

// Governance Orchestrator - Values
export {
  executeGovernedComputation,
  canDomainProceed,
  computeAllDomainSQI,
  createGovernanceContext,
  logGovernanceResult,
} from './governanceOrchestrator';

// Smoothing Governors - Types
export type {
  SmoothingContext,
  SmoothingGovernorResult,
  SmoothingParameter,
  SmoothingStage,
  SmoothingMethod,
} from './smoothingGovernors';

// Smoothing Governors - Values
export {
  evaluateSmoothingGovernor,
  executeGovernedSmoothing,
  checkForbiddenZones,
  applyMedianSmoothing,
  isLargeDeviation,
  getMaxScansForParameter,
  createDefaultSmoothingContext,
  SMOOTHING_SYSTEM_LAW,
  SMOOTHING_GOVERNOR_VERSION,
} from './smoothingGovernors';

// Version
export {
  GOVERNANCE_VERSION,
  isGovernanceCompliant,
  getGovernanceStatus,
} from './version';
