/**
 * AcuVital One Feature Engineering Pipeline
 * Complete orchestration of 7-stage architecture
 */

import { VitalLynxFeatureEngineOutput } from './types';
import { extractPerfusionFeatures } from './perfusionFeatures';
import { extractCouplingFeatures } from './couplingFeatures';
import { extractTemporalStabilityFeatures } from './temporalStabilityFeatures';
import { extractOpticalResponseFeatures } from './opticalResponseFeatures';
import { extractEnvironmentalFeatures } from './environmentalFeatures';
import { computeSignalQualityIndex, SQIInputs } from './signalQualityIndex';
import { compressToLatent, resetLatentState } from './latentCompression';
import { computeBiomarkerOutputs } from './biomarkerTaskHeads';

export interface VitalLynxPipelineInput {
  rppgWaveform: number[];
  rgbChannels: { r: number[]; g: number[]; b: number[] };
  frameIntensities: number[];
  motionVectors: number[];
  faceCoverageRatios: number[];
  frameTimestamps: number[];
  sampleRate?: number;
}

/**
 * Run complete VitalLynx feature engineering pipeline
 */
export function runVitalLynxPipeline(input: VitalLynxPipelineInput): VitalLynxFeatureEngineOutput {
  const startTime = performance.now();
  const sampleRate = input.sampleRate || 30;

  // Stage 1A: Perfusion Dynamics
  const perfusion = extractPerfusionFeatures(input.rppgWaveform, sampleRate);

  // Stage 1B: Cardio-Respiratory Coupling
  const coupling = extractCouplingFeatures(input.rppgWaveform, input.rppgWaveform, sampleRate);

  // Stage 1C: Temporal Stability
  const temporalStability = extractTemporalStabilityFeatures(input.rppgWaveform, input.rgbChannels, sampleRate);

  // Stage 1D: Optical Response (Fairness-Safe)
  const opticalResponse = extractOpticalResponseFeatures(input.rgbChannels);

  // Stage 1E: Environmental Conditioning
  const environmental = extractEnvironmentalFeatures(input.rppgWaveform, input.frameIntensities, input.motionVectors, sampleRate);

  // Stage 2: Signal Quality Index
  const sqiInputs: SQIInputs = {
    motionVectors: input.motionVectors,
    frameIntensities: input.frameIntensities,
    faceCoverageRatios: input.faceCoverageRatios,
    rppgWaveform: input.rppgWaveform,
    frameTimestamps: input.frameTimestamps,
    sampleRate,
  };
  const sqi = computeSignalQualityIndex(sqiInputs);

  // Stage 3: Latent Compression
  const latent = compressToLatent(perfusion, coupling, temporalStability, opticalResponse, environmental);

  // Stage 4 & 5: Biomarker Outputs with Uncertainty
  const { biomarkers, uncertainty } = computeBiomarkerOutputs(latent, sqi, input.rppgWaveform, sampleRate);

  return {
    perfusion, coupling, temporalStability, opticalResponse, environmental,
    sqi, latent, biomarkers, uncertainty,
    timestamp: new Date().toISOString(),
    processingTimeMs: performance.now() - startTime,
    pipelineVersion: '1.0.0-vitallynx',
  };
}

export { resetLatentState };
export * from './types';
