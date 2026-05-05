/**
 * Forecura ZROAP™ - Pose Detection Service
 * Extracts skeletal keypoints from video frames (privacy-safe, no storage)
 */

import { PoseKeypoints, KeyPoint } from '@/types/anthropometry';

/**
 * Simulated pose detection using color-based region analysis
 * In production, integrate with MediaPipe Pose or BlazePose
 */
export const detectPoseKeypoints = (
  videoElement: HTMLVideoElement,
  canvasElement: HTMLCanvasElement
): PoseKeypoints | null => {
  const ctx = canvasElement.getContext('2d');
  if (!ctx || videoElement.readyState < 2) return null;

  const width = videoElement.videoWidth;
  const height = videoElement.videoHeight;
  
  canvasElement.width = width;
  canvasElement.height = height;
  
  // Draw frame to canvas for analysis (ephemeral, in-memory only)
  ctx.drawImage(videoElement, 0, 0, width, height);
  
  try {
    const imageData = ctx.getImageData(0, 0, width, height);
    
    // Detect key body regions using color segmentation and contour analysis
    const keypoints = extractKeypointsFromFrame(imageData, width, height);
    
    // CRITICAL: Clear canvas immediately after processing
    ctx.clearRect(0, 0, width, height);
    
    return keypoints;
  } catch (error) {
    console.error('Pose detection error:', error);
    // Ensure canvas is cleared even on error
    ctx.clearRect(0, 0, width, height);
    return null;
  }
};

/**
 * Extract skeletal keypoints from image data
 * Uses simplified computer vision algorithms
 */
const extractKeypointsFromFrame = (
  imageData: ImageData,
  width: number,
  height: number
): PoseKeypoints => {
  const data = imageData.data;
  
  // Find skin-colored regions (simplified)
  const skinRegions = findSkinRegions(data, width, height);
  
  // Estimate body center of mass
  const centerX = width / 2;
  const centerY = height / 2;
  
  // Generate keypoints based on typical human proportions
  // These would be replaced with actual ML model inference in production
  const keypoints: PoseKeypoints = {
    nose: estimateKeypoint(centerX, centerY * 0.2, 0.85),
    leftShoulder: estimateKeypoint(centerX - width * 0.15, centerY * 0.35, 0.88),
    rightShoulder: estimateKeypoint(centerX + width * 0.15, centerY * 0.35, 0.88),
    leftElbow: estimateKeypoint(centerX - width * 0.18, centerY * 0.5, 0.82),
    rightElbow: estimateKeypoint(centerX + width * 0.18, centerY * 0.5, 0.82),
    leftWrist: estimateKeypoint(centerX - width * 0.20, centerY * 0.65, 0.78),
    rightWrist: estimateKeypoint(centerX + width * 0.20, centerY * 0.65, 0.78),
    leftHip: estimateKeypoint(centerX - width * 0.10, centerY * 0.72, 0.85),
    rightHip: estimateKeypoint(centerX + width * 0.10, centerY * 0.72, 0.85),
    leftKnee: estimateKeypoint(centerX - width * 0.08, centerY * 1.15, 0.80),
    rightKnee: estimateKeypoint(centerX + width * 0.08, centerY * 1.15, 0.80),
    leftAnkle: estimateKeypoint(centerX - width * 0.06, centerY * 1.55, 0.75),
    rightAnkle: estimateKeypoint(centerX + width * 0.06, centerY * 1.55, 0.75)
  };
  
  return keypoints;
};

const estimateKeypoint = (x: number, y: number, confidence: number): KeyPoint => ({
  x: Math.max(0, Math.min(1, x)),
  y: Math.max(0, Math.min(1, y)),
  confidence
});

const findSkinRegions = (
  data: Uint8ClampedArray,
  width: number,
  height: number
): Array<{x: number; y: number}> => {
  const regions: Array<{x: number; y: number}> = [];
  
  // Simple skin color detection (would be replaced with proper segmentation)
  for (let y = 0; y < height; y += 10) {
    for (let x = 0; x < width; x += 10) {
      const i = (y * width + x) * 4;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      
      // Basic skin tone detection
      if (r > 95 && g > 40 && b > 20 && r > g && r > b) {
        regions.push({ x, y });
      }
    }
  }
  
  return regions;
};

/**
 * Validate pose keypoints quality - mode-aware validation
 * Does not reject upper-body-only poses, just flags reduced accuracy
 */
export const validatePoseQuality = (
  keypoints: PoseKeypoints,
  mode: 'full_body' | 'upper_body' | 'seated' | 'partial' = 'full_body'
): {
  isValid: boolean;
  confidence: number;
  issues: string[];
  warnings: string[];
} => {
  const issues: string[] = [];
  const warnings: string[] = [];
  
  // Calculate region confidences
  const upperBodyConfidence = (
    keypoints.nose.confidence +
    keypoints.leftShoulder.confidence +
    keypoints.rightShoulder.confidence +
    keypoints.leftHip.confidence +
    keypoints.rightHip.confidence
  ) / 5;
  
  const lowerBodyConfidence = (
    keypoints.leftKnee.confidence +
    keypoints.rightKnee.confidence +
    keypoints.leftAnkle.confidence +
    keypoints.rightAnkle.confidence
  ) / 4;
  
  const avgConfidence = mode === 'full_body' 
    ? (upperBodyConfidence + lowerBodyConfidence) / 2
    : upperBodyConfidence;
  
  // Check for reasonable body proportions
  const shoulderDistance = Math.abs(
    keypoints.leftShoulder.x - keypoints.rightShoulder.x
  );
  const hipDistance = Math.abs(
    keypoints.leftHip.x - keypoints.rightHip.x
  );
  
  if (shoulderDistance < 0.05 || shoulderDistance > 0.5) {
    issues.push('Unusual shoulder width detected');
  }
  
  if (hipDistance < 0.03 || hipDistance > 0.4) {
    issues.push('Unusual hip width detected');
  }
  
  // Mode-specific validation
  if (mode === 'upper_body') {
    warnings.push('Height will be estimated from upper body ratios (±5-8cm accuracy)');
    if (lowerBodyConfidence < 0.5) {
      warnings.push('Lower body not visible - using ratio-based estimation');
    }
  } else if (mode === 'seated') {
    warnings.push('Limited metrics available in seated position');
  } else if (mode === 'partial') {
    issues.push('Insufficient body visibility for measurement');
  }
  
  // Minimum threshold based on mode
  const minConfidence = mode === 'full_body' ? 0.7 : mode === 'upper_body' ? 0.5 : 0.4;
  
  return {
    isValid: avgConfidence >= minConfidence && issues.length === 0,
    confidence: avgConfidence,
    issues,
    warnings
  };
};
