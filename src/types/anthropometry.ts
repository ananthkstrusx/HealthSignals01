/**
 * Forecura ZROAP™ - Zero-Retention Optical Anthropometry Protocol
 * Types and interfaces for privacy-safe body measurement
 */

export interface KeyPoint {
  x: number;
  y: number;
  confidence: number;
}

export interface PoseKeypoints {
  nose: KeyPoint;
  leftShoulder: KeyPoint;
  rightShoulder: KeyPoint;
  leftElbow: KeyPoint;
  rightElbow: KeyPoint;
  leftWrist: KeyPoint;
  rightWrist: KeyPoint;
  leftHip: KeyPoint;
  rightHip: KeyPoint;
  leftKnee: KeyPoint;
  rightKnee: KeyPoint;
  leftAnkle: KeyPoint;
  rightAnkle: KeyPoint;
}

export interface AnthropometricVector {
  shoulderWidth: number;
  hipWidth: number;
  torsoLength: number;
  legLength: number;
  shoulderHipRatio: number;
  heightProxy: number;
  contourArea: number;
  bodySymmetry: number;
}

export interface BodyMeasurements {
  height_cm: number;
  weight_kg: number;
  bmi: number;
  body_type_vector: [number, number, number]; // [ectomorph, mesomorph, endomorph]
  confidence_score: number;
  timestamp: string;
}

export interface AnthropometryResult {
  patient_id?: string;
  session_id: string;
  height_cm: number;
  weight_kg: number;
  bmi: number;
  body_type_vector: [number, number, number];
  confidence_score: number;
  source: string;
  timestamp: string;
  validation_status: 'valid' | 'low_confidence' | 'retry_needed';
}

export interface ProcessingMetrics {
  frame_processing_time_ms: number;
  pose_detection_time_ms: number;
  inference_time_ms: number;
  total_time_ms: number;
  frames_analyzed: number;
  memory_cleared: boolean;
}
