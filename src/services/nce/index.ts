/**
 * NeuroCognitive Engine (NCE) v1.1 — Public Exports
 */

export { NeuroCognitiveEngine } from './nceOrchestrator';
export * from './nceTypes';
export { encodeFace, encodeEye, encodePhysio, encodeEEG } from './featureEncoder';
export { mapToBrainSpace, cosineSimilarity } from './crossModalMapper';
export { processTemporalStep, resetTemporalState } from './temporalEngine';
export { computeCognitiveState } from './cognitiveStateEngine';
export { computeDerivedMetrics } from './derivedMetricsEngine';
export { computeTrust } from './trustLayer';
export { extractNCEFaceInput, extractNCEEyeInput, buildNCEInputFromScan } from './nceScanBridge';
