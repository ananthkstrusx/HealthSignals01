/**
 * VitalFusion Biomarker Engine
 * End-to-end pipeline integrating all SQI modules
 */

import { calculateVFSQI, VFSQIResult, VFSQIInput } from './vfSqiEngine';
import { getFacialFeatures, getRPPGFeatures, mergeVitalFusionFeatures } from './featureExtractor';
import { calibrateAndFuse, BiomarkerPredictions, CalibratedResult } from './dualPipelineCalibration';
import { applyMultiSignalEMA, resetEMAState } from './multiSignalEmaSmoothing';
import { applyGuardrails, GuardrailResult } from './guardrails';
import { applyStabilization, StabilizationConfig } from './trainingFreeStabilization';
import { logDiagnostics } from './diagnostics';

export interface BiomarkerEngineInput {
  vfsqiInput: VFSQIInput;
  videoFrame: ImageData;
  odSignals: { green: number[] };
  biomarkerPredictions: BiomarkerPredictions[];
}

export interface BiomarkerEngineOutput {
  vfsqi: VFSQIResult;
  biomarkers: Record<string, {
    final_value: number;
    confidence: number;
    calibrated: CalibratedResult;
    smoothed: { rppg: number; facial: number; fused: number };
    guardrail: GuardrailResult;
  }>;
  timestamp: string;
}

/**
 * Run the complete VitalFusion biomarker engine pipeline
 * 
 * Stages:
 * 1. Extract facial + rPPG features
 * 2. Compute VF-SQI (quality scoring)
 * 3. Calibration of each channel (A/B correction)
 * 4. Channel-level EMA smoothing
 * 5. VitalFusion weighted fusion (based on SQI)
 * 6. Fusion-level EMA smoothing
 * 7. Guardrails
 * 8. Final JSON output with confidence scores
 */
export const runBiomarkerEngine = (
  input: BiomarkerEngineInput,
  enableStabilization: boolean = true
): BiomarkerEngineOutput => {
  // Stage 1: Feature Extraction
  const facialFeatures = getFacialFeatures(input.videoFrame);
  const rppgFeatures = getRPPGFeatures(input.odSignals);
  const unifiedFeatures = mergeVitalFusionFeatures(facialFeatures, rppgFeatures);

  // Stage 2: VF-SQI Calculation
  const vfsqi = calculateVFSQI(input.vfsqiInput);

  // Check quality gate
  if (vfsqi.quality === 'low') {
    console.warn('⚠️ VF-SQI below threshold (< 45). Stopping biomarker estimation.');
    return {
      vfsqi,
      biomarkers: {},
      timestamp: new Date().toISOString(),
    };
  }

  // Stage 3-8: Process each biomarker
  const biomarkers: BiomarkerEngineOutput['biomarkers'] = {};

  for (const prediction of input.biomarkerPredictions) {
    // Stage 3: Dual-pipeline calibration
    const calibrated = calibrateAndFuse(prediction, vfsqi);

    // Stage 4-6: Multi-signal EMA smoothing
    const smoothed = applyMultiSignalEMA(
      prediction.biomarker,
      calibrated.rppg_corrected,
      calibrated.facial_corrected,
      calibrated.fused_value,
      vfsqi
    );

    // Apply training-free stabilization if enabled
    let stabilizedValue = smoothed.fused;
    if (enableStabilization) {
      stabilizedValue = applyStabilization(
        prediction.biomarker,
        smoothed.fused,
        vfsqi
      );
    }

    // Stage 7: Guardrails
    const guardrail = applyGuardrails(prediction.biomarker, stabilizedValue);

    // Calculate confidence score based on VF-SQI
    const confidence = calculateConfidence(vfsqi);

    biomarkers[prediction.biomarker] = {
      final_value: guardrail.value,
      confidence,
      calibrated,
      smoothed,
      guardrail,
    };

    // Log diagnostics
    logDiagnostics({
      biomarker: prediction.biomarker,
      vfsqi,
      rawPredictions: { rppg: prediction.rppg_raw, facial: prediction.facial_raw },
      calibrated,
      smoothed,
      guardrail,
    });
  }

  return {
    vfsqi,
    biomarkers,
    timestamp: new Date().toISOString(),
  };
};

/**
 * Calculate confidence score from VF-SQI
 */
const calculateConfidence = (vfsqi: VFSQIResult): number => {
  // Map VF-SQI (0-100) to confidence (0-1)
  const baseConfidence = vfsqi.vfsqi / 100;

  // Quality-based adjustment
  let qualityBonus = 0;
  if (vfsqi.quality === 'high') qualityBonus = 0.1;
  else if (vfsqi.quality === 'medium') qualityBonus = 0.05;

  return Math.min(1.0, baseConfidence + qualityBonus);
};

/**
 * Reset engine state (for new sessions)
 */
export const resetBiomarkerEngine = (): void => {
  resetEMAState();
  console.log('🔄 Biomarker engine state reset');
};
