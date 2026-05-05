/**
 * Forecura ZROAP™ - Upper Body Estimation Service
 * Estimates full body measurements from upper body only using anatomical ratios
 */

import { PoseKeypoints, AnthropometricVector } from '@/types/anthropometry';

// Anthropometric ratios based on scientific literature
const ANATOMICAL_RATIOS = {
  // Head-to-height ratio (average across populations)
  HEAD_TO_HEIGHT: { mean: 0.135, std: 0.015 },
  
  // Torso (shoulder midpoint to hip midpoint) to height ratio
  TORSO_TO_HEIGHT: { mean: 0.30, std: 0.025 },
  
  // Shoulder width to height ratio
  SHOULDER_TO_HEIGHT: { mean: 0.26, std: 0.03 },
  
  // Arm span to height ratio (nearly 1:1)
  ARM_SPAN_TO_HEIGHT: { mean: 1.0, std: 0.04 },
  
  // Sitting height to total height ratio
  SITTING_TO_STANDING: { mean: 0.52, std: 0.02 }
};

export interface UpperBodyEstimate {
  estimated_height_cm: number;
  height_uncertainty_cm: number;
  estimation_method: string;
  confidence: number;
  methods_used: string[];
}

/**
 * Estimate height from upper body measurements only
 * Uses multiple methods and combines for robustness
 */
export const estimateHeightFromUpperBody = (
  keypoints: PoseKeypoints,
  knownHeight?: number
): UpperBodyEstimate => {
  const estimates: Array<{ value: number; weight: number; method: string }> = [];
  
  // Method 1: Torso length ratio
  const torsoEstimate = estimateFromTorsoLength(keypoints);
  if (torsoEstimate) {
    estimates.push({ ...torsoEstimate, method: 'torso_ratio' });
  }
  
  // Method 2: Shoulder width ratio
  const shoulderEstimate = estimateFromShoulderWidth(keypoints);
  if (shoulderEstimate) {
    estimates.push({ ...shoulderEstimate, method: 'shoulder_ratio' });
  }
  
  // Method 3: Head height ratio
  const headEstimate = estimateFromHeadSize(keypoints);
  if (headEstimate) {
    estimates.push({ ...headEstimate, method: 'head_ratio' });
  }
  
  // Method 4: Arm span (if wrists visible)
  const armSpanEstimate = estimateFromArmSpan(keypoints);
  if (armSpanEstimate) {
    estimates.push({ ...armSpanEstimate, method: 'arm_span' });
  }
  
  if (estimates.length === 0) {
    // Fallback: use population average
    return {
      estimated_height_cm: 170,
      height_uncertainty_cm: 15,
      estimation_method: 'population_average',
      confidence: 0.3,
      methods_used: ['fallback']
    };
  }
  
  // Weighted average of estimates
  const totalWeight = estimates.reduce((sum, e) => sum + e.weight, 0);
  const weightedHeight = estimates.reduce((sum, e) => sum + e.value * e.weight, 0) / totalWeight;
  
  // Calculate uncertainty from spread of estimates
  const variance = estimates.reduce(
    (sum, e) => sum + Math.pow(e.value - weightedHeight, 2) * e.weight,
    0
  ) / totalWeight;
  const uncertainty = Math.sqrt(variance) + 5; // Add base uncertainty
  
  const avgConfidence = estimates.reduce((sum, e) => sum + e.weight, 0) / estimates.length;
  
  return {
    estimated_height_cm: Math.round(weightedHeight * 10) / 10,
    height_uncertainty_cm: Math.round(uncertainty * 10) / 10,
    estimation_method: 'multi_ratio_fusion',
    confidence: Math.min(0.75, avgConfidence), // Cap confidence for upper body estimates
    methods_used: estimates.map(e => e.method)
  };
};

/**
 * Estimate height from torso length
 */
const estimateFromTorsoLength = (
  keypoints: PoseKeypoints
): { value: number; weight: number } | null => {
  const shoulderMid = {
    x: (keypoints.leftShoulder.x + keypoints.rightShoulder.x) / 2,
    y: (keypoints.leftShoulder.y + keypoints.rightShoulder.y) / 2
  };
  
  const hipMid = {
    x: (keypoints.leftHip.x + keypoints.rightHip.x) / 2,
    y: (keypoints.leftHip.y + keypoints.rightHip.y) / 2
  };
  
  const confidence = Math.min(
    keypoints.leftShoulder.confidence,
    keypoints.rightShoulder.confidence,
    keypoints.leftHip.confidence,
    keypoints.rightHip.confidence
  );
  
  if (confidence < 0.5) return null;
  
  // Torso length in normalized coordinates
  const torsoLength = Math.sqrt(
    Math.pow(hipMid.x - shoulderMid.x, 2) + 
    Math.pow(hipMid.y - shoulderMid.y, 2)
  );
  
  // Estimate height: torso = 30% of height on average
  // Assume video frame captures about 1.5m of vertical space
  const estimatedTorsoCm = torsoLength * 150; // rough pixel-to-cm conversion
  const estimatedHeight = estimatedTorsoCm / ANATOMICAL_RATIOS.TORSO_TO_HEIGHT.mean;
  
  return {
    value: Math.max(140, Math.min(220, estimatedHeight)),
    weight: confidence * 0.8
  };
};

/**
 * Estimate height from shoulder width
 */
const estimateFromShoulderWidth = (
  keypoints: PoseKeypoints
): { value: number; weight: number } | null => {
  const confidence = Math.min(
    keypoints.leftShoulder.confidence,
    keypoints.rightShoulder.confidence
  );
  
  if (confidence < 0.5) return null;
  
  const shoulderWidth = Math.abs(
    keypoints.rightShoulder.x - keypoints.leftShoulder.x
  );
  
  // Shoulder width = ~26% of height
  const estimatedShoulderCm = shoulderWidth * 150;
  const estimatedHeight = estimatedShoulderCm / ANATOMICAL_RATIOS.SHOULDER_TO_HEIGHT.mean;
  
  return {
    value: Math.max(140, Math.min(220, estimatedHeight)),
    weight: confidence * 0.6
  };
};

/**
 * Estimate height from head size (nose to shoulder distance as proxy)
 */
const estimateFromHeadSize = (
  keypoints: PoseKeypoints
): { value: number; weight: number } | null => {
  const shoulderMid = {
    x: (keypoints.leftShoulder.x + keypoints.rightShoulder.x) / 2,
    y: (keypoints.leftShoulder.y + keypoints.rightShoulder.y) / 2
  };
  
  const confidence = Math.min(
    keypoints.nose.confidence,
    keypoints.leftShoulder.confidence,
    keypoints.rightShoulder.confidence
  );
  
  if (confidence < 0.5) return null;
  
  const headLength = Math.sqrt(
    Math.pow(keypoints.nose.x - shoulderMid.x, 2) +
    Math.pow(keypoints.nose.y - shoulderMid.y, 2)
  );
  
  // Head + neck = ~13.5% of height
  const estimatedHeadCm = headLength * 150;
  const estimatedHeight = estimatedHeadCm / ANATOMICAL_RATIOS.HEAD_TO_HEIGHT.mean;
  
  return {
    value: Math.max(140, Math.min(220, estimatedHeight)),
    weight: confidence * 0.5
  };
};

/**
 * Estimate height from arm span
 */
const estimateFromArmSpan = (
  keypoints: PoseKeypoints
): { value: number; weight: number } | null => {
  const confidence = Math.min(
    keypoints.leftWrist.confidence,
    keypoints.rightWrist.confidence
  );
  
  if (confidence < 0.5) return null;
  
  const armSpan = Math.sqrt(
    Math.pow(keypoints.rightWrist.x - keypoints.leftWrist.x, 2) +
    Math.pow(keypoints.rightWrist.y - keypoints.leftWrist.y, 2)
  );
  
  // Arm span ≈ height (DaVinci's Vitruvian Man)
  const estimatedSpanCm = armSpan * 150;
  const estimatedHeight = estimatedSpanCm / ANATOMICAL_RATIOS.ARM_SPAN_TO_HEIGHT.mean;
  
  return {
    value: Math.max(140, Math.min(220, estimatedHeight)),
    weight: confidence * 0.7
  };
};

/**
 * Estimate weight from upper body features (less accurate)
 */
export const estimateWeightFromUpperBody = (
  features: AnthropometricVector,
  estimatedHeight: number
): { estimated_weight_kg: number; weight_uncertainty_kg: number } => {
  // Use shoulder-hip ratio and torso proportions
  const baseWeight = (estimatedHeight - 100) * 0.9; // Broca's index variant
  
  // Adjust based on shoulder-hip ratio (broader = heavier)
  const shapeAdjustment = (features.shoulderHipRatio - 1.0) * 10;
  
  const estimatedWeight = baseWeight + shapeAdjustment;
  
  return {
    estimated_weight_kg: Math.round(Math.max(40, Math.min(150, estimatedWeight)) * 10) / 10,
    weight_uncertainty_kg: 8 // Higher uncertainty for upper body only
  };
};
