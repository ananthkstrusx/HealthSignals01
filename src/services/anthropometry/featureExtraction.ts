/**
 * Forecura ZROAP™ - Anthropometric Feature Extraction
 * Converts pose keypoints to mathematical feature vectors
 */

import { PoseKeypoints, AnthropometricVector } from '@/types/anthropometry';

/**
 * Extract anthropometric features from pose keypoints
 * These are dimensionless ratios and normalized distances
 */
export const extractAnthropometricFeatures = (
  keypoints: PoseKeypoints,
  videoWidth: number,
  videoHeight: number
): AnthropometricVector => {
  // Calculate key body measurements (normalized)
  const shoulderWidth = calculateDistance(
    keypoints.leftShoulder,
    keypoints.rightShoulder
  );
  
  const hipWidth = calculateDistance(
    keypoints.leftHip,
    keypoints.rightHip
  );
  
  const torsoLength = calculateDistance(
    averagePoint(keypoints.leftShoulder, keypoints.rightShoulder),
    averagePoint(keypoints.leftHip, keypoints.rightHip)
  );
  
  const leftLegLength = calculateDistance(
    keypoints.leftHip,
    keypoints.leftAnkle
  );
  
  const rightLegLength = calculateDistance(
    keypoints.rightHip,
    keypoints.rightAnkle
  );
  
  const legLength = (leftLegLength + rightLegLength) / 2;
  
  // Calculate ratios (independent of distance from camera)
  const shoulderHipRatio = shoulderWidth / (hipWidth + 0.001);
  
  // Height proxy (total body length relative to frame)
  const heightProxy = (torsoLength + legLength) / videoHeight;
  
  // Body symmetry (left-right balance)
  const bodySymmetry = 1 - Math.abs(leftLegLength - rightLegLength);
  
  // Contour area (simplified - would use actual silhouette in production)
  const contourArea = estimateBodyArea(keypoints, videoWidth, videoHeight);
  
  return {
    shoulderWidth,
    hipWidth,
    torsoLength,
    legLength,
    shoulderHipRatio,
    heightProxy,
    contourArea,
    bodySymmetry
  };
};

/**
 * Calculate Euclidean distance between two points
 */
const calculateDistance = (p1: { x: number; y: number }, p2: { x: number; y: number }): number => {
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  return Math.sqrt(dx * dx + dy * dy);
};

/**
 * Calculate average point between two keypoints
 */
const averagePoint = (
  p1: { x: number; y: number },
  p2: { x: number; y: number }
): { x: number; y: number } => ({
  x: (p1.x + p2.x) / 2,
  y: (p1.y + p2.y) / 2
});

/**
 * Estimate body area from keypoints (simplified)
 */
const estimateBodyArea = (
  keypoints: PoseKeypoints,
  width: number,
  height: number
): number => {
  // Create a simple polygon from key body points
  const points = [
    keypoints.nose,
    keypoints.leftShoulder,
    keypoints.leftElbow,
    keypoints.leftWrist,
    keypoints.leftHip,
    keypoints.leftKnee,
    keypoints.leftAnkle,
    keypoints.rightAnkle,
    keypoints.rightKnee,
    keypoints.rightHip,
    keypoints.rightWrist,
    keypoints.rightElbow,
    keypoints.rightShoulder
  ];
  
  // Simplified area calculation (shoelace formula)
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    area += points[i].x * points[j].y;
    area -= points[j].x * points[i].y;
  }
  
  return Math.abs(area) / 2;
};

/**
 * Normalize features for consistent scale
 */
export const normalizeFeatures = (features: AnthropometricVector): number[] => {
  return [
    features.shoulderWidth,
    features.hipWidth,
    features.torsoLength,
    features.legLength,
    features.shoulderHipRatio,
    features.heightProxy,
    features.contourArea,
    features.bodySymmetry
  ];
};
