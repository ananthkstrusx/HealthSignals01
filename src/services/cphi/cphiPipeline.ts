/**
 * CPHI Pipeline Orchestrator
 * Runs the complete CPHI computation: indices → risk → score
 */

import { PhysiologicalVitals } from '@/types/physiologicalVitals';
import { computeVSI, computeMBI, computeNRC, VSIResult, MBIResult, NRCResult } from './compositeIndices';
import { assessRisk, RiskAssessmentResult } from './riskIntelligence';
import { computeCPHIScore, CPHIResult } from './cphiScore';

export interface CPHIPipelineInput extends PhysiologicalVitals {
  baselineDeviations?: Record<string, number>;
  baselineDeviationMagnitude?: number;
}

export interface CPHIPipelineResult {
  vsi: VSIResult;
  mbi: MBIResult;
  nrc: NRCResult;
  risk: RiskAssessmentResult;
  cphi: CPHIResult;
  timestamp: string;
  processingTimeMs: number;
}

/**
 * Run the complete CPHI pipeline from raw vitals to unified health score
 */
export function runCPHIPipeline(input: CPHIPipelineInput): CPHIPipelineResult {
  const start = performance.now();

  // Layer 3: Composite indices (accepts PhysiologicalVitals directly)
  const vsi = computeVSI(input);
  const mbi = computeMBI(input);
  const nrc = computeNRC(input);

  // Layer 5: Risk assessment
  const risk = assessRisk({
    vitals: input,
    vsi,
    mbi,
    nrc,
    baselineDeviations: input.baselineDeviations,
  });

  // Layer 4: CPHI unified score
  const cphi = computeCPHIScore({
    vsi,
    mbi,
    nrc,
    riskAssessment: risk,
    baselineDeviationMagnitude: input.baselineDeviationMagnitude,
  });

  return {
    vsi,
    mbi,
    nrc,
    risk,
    cphi,
    timestamp: new Date().toISOString(),
    processingTimeMs: performance.now() - start,
  };
}
