/**
 * VitalFusion SQI Engine
 * Calculates combined Signal Quality Index from rPPG and Facial pipelines
 * Enhanced with Layer 2 Quality Metrics (VPQ, LQI, SNR)
 */

import { calculateRPPGSQI, RPPGMetrics } from './rppgSqiCalculator';
import { calculateFacialSQI, FacialMetrics } from './facialSqiCalculator';
import { 
  computeVPQ, 
  computeLQI, 
  computeSNR, 
  getFormulaConfidence,
  VPQResult,
  LQIResult,
  SNRResult
} from './qualityMetrics';
import { calculateUnifiedSNR } from './unifiedSnrCalculator';

export interface VFSQIResult {
  vfsqi: number; // 0-100
  quality: 'low' | 'medium' | 'high';
  rppg: {
    snr: number;
    pulse_strength: number;
    motion: number;
  };
  facial: {
    illumination: number;
    roi_stability: number;
    texture_clarity: number;
    perfusion_contrast: number;
  };
  // Layer 2: Enhanced quality metrics
  qualityMetrics?: {
    vpq: VPQResult;
    lqi: LQIResult;
    snr: SNRResult;
    overallConfidence: number;
    shouldApplyFormula: boolean;
  };
}

export interface VFSQIInput {
  rppgWaveform: number[];
  facialRoiStability: number[][];
  illuminationHistogram: number[];
  opticalFlowVectors: number[][];
  chrominanceNoiseRatio: number;
  microPerfusionVariance: number;
  boundingBoxJitter: number;
  compressionArtifacts: number;
  // Layer 2: Optional enhanced inputs
  videoFrames?: ImageData[]; // For LQI computation
  fps?: number; // For SNR computation
  enableEnhancedMetrics?: boolean; // Enable Layer 2 metrics
}

/**
 * Calculate VitalFusion SQI from both rPPG and facial video pipelines
 * Final SQI = 0.55 * FacialSQI + 0.45 * rPPG SQI
 * Enhanced with Layer 2 quality metrics (VPQ, LQI, SNR)
 */
export const calculateVFSQI = (input: VFSQIInput): VFSQIResult => {
  // Extract rPPG metrics - Use unified SNR calculator
  const snrResult = calculateUnifiedSNR(input.rppgWaveform);
  const rppgMetrics: RPPGMetrics = {
    waveform: input.rppgWaveform,
    snr: snrResult.snr_ratio, // Use ratio for compatibility with existing code
    motion: input.boundingBoxJitter,
  };

  // Extract facial metrics
  const facialMetrics: FacialMetrics = {
    roiStability: input.facialRoiStability,
    illumination: input.illuminationHistogram,
    opticalFlow: input.opticalFlowVectors,
    cnr: input.chrominanceNoiseRatio,
    perfusionVariance: input.microPerfusionVariance,
    compressionIndex: input.compressionArtifacts,
  };

  // Calculate component SQIs
  const rppgSqi = calculateRPPGSQI(rppgMetrics);
  const facialSqi = calculateFacialSQI(facialMetrics);

  // Weighted fusion: 55% facial, 45% rPPG
  let vfsqi = Math.round(0.55 * facialSqi.overall + 0.45 * rppgSqi.overall);

  // Layer 2: Compute enhanced quality metrics if enabled
  let qualityMetrics: VFSQIResult['qualityMetrics'];
  if (input.enableEnhancedMetrics) {
    const fps = input.fps || 30;
    
    // Compute VPQ, LQI, SNR
    const vpq = computeVPQ(input.rppgWaveform, input.boundingBoxJitter, fps);
    const lqi = input.videoFrames 
      ? computeLQI(input.videoFrames)
      : { lqi: 0.7, perFrameScores: [], clippingDetected: false, components: { brightness: 0, uniformity: 0, colorTemperature: 0, overexposureRatio: 0, underexposureRatio: 0 } };
    const snr = computeSNR(input.rppgWaveform, fps);
    
    // Get formula confidence
    const confidence = getFormulaConfidence(vpq, lqi, snr);
    
    qualityMetrics = {
      vpq,
      lqi,
      snr,
      overallConfidence: confidence.confidence,
      shouldApplyFormula: confidence.shouldApplyFormula
    };
    
    // Adjust VFSQI based on confidence
    // If confidence is low, reduce VFSQI accordingly
    if (!confidence.shouldApplyFormula) {
      vfsqi = Math.round(vfsqi * 0.6); // Reduce by 40% if quality too low
    } else {
      // Apply confidence-based adjustment
      const confidenceBonus = (confidence.confidence - 0.5) * 20; // ±10 points
      vfsqi = Math.max(0, Math.min(100, Math.round(vfsqi + confidenceBonus)));
    }
  }

  // Determine quality level
  let quality: 'low' | 'medium' | 'high';
  if (vfsqi < 45) {
    quality = 'low';
  } else if (vfsqi < 70) {
    quality = 'medium';
  } else {
    quality = 'high';
  }

  return {
    vfsqi,
    quality,
    rppg: {
      snr: rppgSqi.snr,
      pulse_strength: rppgSqi.pulse_strength,
      motion: rppgSqi.motion,
    },
    facial: {
      illumination: facialSqi.illumination,
      roi_stability: facialSqi.roi_stability,
      texture_clarity: facialSqi.texture_clarity,
      perfusion_contrast: facialSqi.perfusion_contrast,
    },
    qualityMetrics
  };
};

// NOTE: Local calculateSNR removed - using unified calculateUnifiedSNR from unifiedSnrCalculator.ts

/**
 * Get quality thresholds for pipeline behavior
 */
export const getQualityThresholds = () => ({
  low: { max: 45, action: 'stop', message: 'Low quality - biomarker estimation stopped' },
  medium: { min: 45, max: 70, action: 'high_smoothing', message: 'Medium quality - using higher smoothing' },
  high: { min: 70, action: 'full_precision', message: 'High quality - full precision pipeline' },
});
