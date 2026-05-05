/**
 * CPHI — Computational Preventive Health Intelligence
 * Core computation engine entry point
 */

export { type PhysiologicalVitals } from '@/types/physiologicalVitals';

export {
  computeVSI,
  computeMBI,
  computeNRC,
  type CompositeIndicesInput,
  type VSIResult,
  type MBIResult,
  type NRCResult,
} from './compositeIndices';

export {
  computeCPHIScore,
  type CPHIInput,
  type CPHIResult,
  type CPHICategory,
} from './cphiScore';

export {
  assessRisk,
  type RiskInput,
  type RiskAssessmentResult,
  type RiskDomain,
} from './riskIntelligence';

export {
  runCPHIPipeline,
  type CPHIPipelineInput,
  type CPHIPipelineResult,
} from './cphiPipeline';

export {
  getLatestUserCPHI,
  getRecentPatientScans,
  getPopulationCPHI,
  getWorkforceCPHI,
  type CPHIPatientRecord,
  type CPHIWorkerRecord,
} from './cphiDataService';

// Re-export integrated types for consumers
export type { LongitudinalBaselineResult } from '@/services/vitals/longitudinalBaselineEngine';
export type { PTIState } from '@/services/pti/ptiReasoningEngine';
