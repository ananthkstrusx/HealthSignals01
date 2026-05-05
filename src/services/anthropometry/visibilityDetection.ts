/**
 * Forecura ZROAP™ - Visibility Detection Service
 * Detects which body parts are visible and selects appropriate estimation mode
 */

import { PoseKeypoints } from '@/types/anthropometry';

export type VisibilityMode = 'full_body' | 'upper_body' | 'seated' | 'partial';

export interface VisibilityResult {
  mode: VisibilityMode;
  overallScore: number;
  regions: {
    head: number;
    torso: number;
    arms: number;
    legs: number;
  };
  missingKeypoints: string[];
  guidance: string;
  accuracyMultiplier: number;
}

const VISIBILITY_THRESHOLDS = {
  HIGH: 0.7,
  MEDIUM: 0.5,
  LOW: 0.3
};

/**
 * Detect which visibility mode is appropriate based on keypoint confidence
 */
export const detectVisibilityMode = (keypoints: PoseKeypoints): VisibilityResult => {
  const regions = calculateRegionVisibility(keypoints);
  const missingKeypoints = findMissingKeypoints(keypoints);
  
  // Determine mode based on region visibility
  let mode: VisibilityMode;
  let guidance: string;
  let accuracyMultiplier: number;
  
  if (regions.head >= VISIBILITY_THRESHOLDS.HIGH && 
      regions.torso >= VISIBILITY_THRESHOLDS.HIGH && 
      regions.legs >= VISIBILITY_THRESHOLDS.HIGH) {
    mode = 'full_body';
    guidance = 'Full body visible - optimal accuracy';
    accuracyMultiplier = 1.0;
  } else if (regions.head >= VISIBILITY_THRESHOLDS.MEDIUM && 
             regions.torso >= VISIBILITY_THRESHOLDS.MEDIUM && 
             regions.legs < VISIBILITY_THRESHOLDS.MEDIUM) {
    mode = 'upper_body';
    guidance = 'Upper body only - height will be estimated from torso ratios';
    accuracyMultiplier = 0.75;
  } else if (regions.head >= VISIBILITY_THRESHOLDS.MEDIUM && 
             regions.torso >= VISIBILITY_THRESHOLDS.LOW) {
    mode = 'seated';
    guidance = 'Seated/partial view - limited metrics available';
    accuracyMultiplier = 0.5;
  } else {
    mode = 'partial';
    guidance = 'Insufficient visibility - please step back or adjust position';
    accuracyMultiplier = 0.25;
  }
  
  const overallScore = (regions.head + regions.torso + regions.arms + regions.legs) / 4;
  
  return {
    mode,
    overallScore,
    regions,
    missingKeypoints,
    guidance,
    accuracyMultiplier
  };
};

/**
 * Calculate visibility score for each body region
 */
const calculateRegionVisibility = (keypoints: PoseKeypoints): VisibilityResult['regions'] => {
  // Head region: nose
  const head = keypoints.nose.confidence;
  
  // Torso region: shoulders and hips
  const torso = (
    keypoints.leftShoulder.confidence +
    keypoints.rightShoulder.confidence +
    keypoints.leftHip.confidence +
    keypoints.rightHip.confidence
  ) / 4;
  
  // Arms region: elbows and wrists
  const arms = (
    keypoints.leftElbow.confidence +
    keypoints.rightElbow.confidence +
    keypoints.leftWrist.confidence +
    keypoints.rightWrist.confidence
  ) / 4;
  
  // Legs region: knees and ankles
  const legs = (
    keypoints.leftKnee.confidence +
    keypoints.rightKnee.confidence +
    keypoints.leftAnkle.confidence +
    keypoints.rightAnkle.confidence
  ) / 4;
  
  return { head, torso, arms, legs };
};

/**
 * Find keypoints with low confidence
 */
const findMissingKeypoints = (keypoints: PoseKeypoints): string[] => {
  const missing: string[] = [];
  const threshold = VISIBILITY_THRESHOLDS.MEDIUM;
  
  const keypointNames: Array<[keyof PoseKeypoints, string]> = [
    ['nose', 'Head'],
    ['leftShoulder', 'Left Shoulder'],
    ['rightShoulder', 'Right Shoulder'],
    ['leftElbow', 'Left Elbow'],
    ['rightElbow', 'Right Elbow'],
    ['leftWrist', 'Left Wrist'],
    ['rightWrist', 'Right Wrist'],
    ['leftHip', 'Left Hip'],
    ['rightHip', 'Right Hip'],
    ['leftKnee', 'Left Knee'],
    ['rightKnee', 'Right Knee'],
    ['leftAnkle', 'Left Ankle'],
    ['rightAnkle', 'Right Ankle']
  ];
  
  keypointNames.forEach(([key, name]) => {
    if (keypoints[key].confidence < threshold) {
      missing.push(name);
    }
  });
  
  return missing;
};

/**
 * Get available metrics for a given visibility mode
 */
export const getAvailableMetrics = (mode: VisibilityMode): string[] => {
  switch (mode) {
    case 'full_body':
      return ['height', 'weight', 'bmi', 'body_type', 'shoulder_width', 'hip_width', 'leg_length'];
    case 'upper_body':
      return ['estimated_height', 'estimated_weight', 'bmi', 'body_type', 'shoulder_width'];
    case 'seated':
      return ['shoulder_width', 'torso_ratio'];
    case 'partial':
      return [];
  }
};
