/**
 * Simplified Quality Metrics API for Orchestrator
 */

import { computeVPQ, computeLQI, computeSNR } from './qualityMetrics';
import type { VFSQIInput } from './vfSqiEngine';

export interface QualityMetrics {
  vpq: number;
  lqi: number;
  snr: number;
}

/**
 * Compute all quality metrics (simplified interface)
 */
export const computeQualityMetrics = (input: VFSQIInput): QualityMetrics => {
  const signal = (input as any).rppgSignal || [];
  const vpqResult = computeVPQ(signal, 0.1, 30);
  const lqiResult = computeLQI([], 400);
  const snrResult = computeSNR(signal, 30);
  
  return {
    vpq: vpqResult.vpq,
    lqi: lqiResult.lqi,
    snr: snrResult.snr / 20, // Normalize to 0-1
  };
};
