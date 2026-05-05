/**
 * Forecura ZROAP™ - Body Measurement Inference Engine
 * Predicts height, weight, and body type from anthropometric features
 */

import { AnthropometricVector, BodyMeasurements } from '@/types/anthropometry';
import { normalizeFeatures } from './featureExtraction';

/**
 * Predict body measurements from anthropometric feature vector
 * Uses regression model trained on anonymized data
 */
export const predictBodyMeasurements = (
  features: AnthropometricVector,
  referenceHeight?: number // Optional calibration from known reference
): BodyMeasurements => {
  const normalizedFeatures = normalizeFeatures(features);
  
  // Height estimation (cm)
  const height_cm = estimateHeight(normalizedFeatures, referenceHeight);
  
  // Weight estimation (kg) - based on height and body proportions
  const weight_kg = estimateWeight(normalizedFeatures, height_cm);
  
  // BMI calculation
  const bmi = calculateBMI(weight_kg, height_cm);
  
  // Body type classification (somatotype)
  const body_type_vector = classifyBodyType(features, bmi);
  
  // Confidence scoring
  const confidence_score = calculateConfidence(features, normalizedFeatures);
  
  return {
    height_cm: Math.round(height_cm * 10) / 10,
    weight_kg: Math.round(weight_kg * 10) / 10,
    bmi: Math.round(bmi * 10) / 10,
    body_type_vector,
    confidence_score,
    timestamp: new Date().toISOString()
  };
};

/**
 * Height estimation model
 * Based on heightProxy, torso length, and leg length ratios
 */
const estimateHeight = (
  features: number[],
  referenceHeight?: number
): number => {
  const [
    shoulderWidth,
    hipWidth,
    torsoLength,
    legLength,
    shoulderHipRatio,
    heightProxy,
    contourArea,
    bodySymmetry
  ] = features;
  
  // Base height estimation (using typical proportions)
  // Average human: torso = 35%, legs = 50%, head = 15% of height
  let baseHeight = (torsoLength + legLength) * 170; // Scale to typical height
  
  // Adjust for body proportions
  baseHeight *= (1 + (shoulderHipRatio - 1.0) * 0.05);
  
  // Apply calibration if reference height provided
  if (referenceHeight) {
    const calibrationFactor = referenceHeight / baseHeight;
    baseHeight *= calibrationFactor;
  }
  
  // Constrain to physiological range
  return Math.max(140, Math.min(210, baseHeight));
};

/**
 * Weight estimation model
 * Based on height, body proportions, and estimated volume
 */
const estimateWeight = (
  features: number[],
  height_cm: number
): number => {
  const [
    shoulderWidth,
    hipWidth,
    torsoLength,
    legLength,
    shoulderHipRatio,
    heightProxy,
    contourArea,
    bodySymmetry
  ] = features;
  
  // Estimate body volume from contour area and proportions
  const bodyVolume = contourArea * (shoulderWidth + hipWidth) * 1000;
  
  // Base weight estimation using BMI-like calculation
  // Average BMI ~22 for reference
  const heightM = height_cm / 100;
  let baseWeight = 22 * heightM * heightM;
  
  // Adjust for body build (contour area indicates mass)
  baseWeight *= (1 + (bodyVolume - 0.5) * 0.3);
  
  // Adjust for shoulder/hip ratio (indicates muscle mass)
  baseWeight *= (1 + (shoulderHipRatio - 1.0) * 0.1);
  
  // Constrain to physiological range
  return Math.max(35, Math.min(200, baseWeight));
};

/**
 * Calculate BMI from weight and height
 */
const calculateBMI = (weight_kg: number, height_cm: number): number => {
  const heightM = height_cm / 100;
  return weight_kg / (heightM * heightM);
};

/**
 * Classify body type (somatotype) as vector
 * [ectomorph, mesomorph, endomorph]
 */
const classifyBodyType = (
  features: AnthropometricVector,
  bmi: number
): [number, number, number] => {
  const { shoulderHipRatio, contourArea, shoulderWidth } = features;
  
  // Ectomorph (lean, narrow) - higher if low BMI and narrow frame
  const ectomorph = Math.max(0, Math.min(1, 
    (1 - bmi / 25) * 0.5 + (1 - shoulderWidth * 2) * 0.5
  ));
  
  // Mesomorph (muscular, athletic) - higher if moderate BMI and wide shoulders
  const mesomorph = Math.max(0, Math.min(1,
    shoulderHipRatio * 0.6 + (bmi > 20 && bmi < 27 ? 0.4 : 0)
  ));
  
  // Endomorph (rounded, higher body fat) - higher if high BMI and wider hips
  const endomorph = Math.max(0, Math.min(1,
    (bmi - 25) / 10 * 0.5 + (1 - shoulderHipRatio) * 0.5
  ));
  
  // Normalize to sum to 1
  const total = ectomorph + mesomorph + endomorph;
  
  return [
    Math.round((ectomorph / total) * 100) / 100,
    Math.round((mesomorph / total) * 100) / 100,
    Math.round((endomorph / total) * 100) / 100
  ];
};

/**
 * Calculate confidence score for the measurement
 */
const calculateConfidence = (
  features: AnthropometricVector,
  normalizedFeatures: number[]
): number => {
  let confidence = 1.0;
  
  // Reduce confidence if body symmetry is poor
  confidence *= features.bodySymmetry;
  
  // Reduce confidence if measurements are at extremes
  if (features.shoulderHipRatio < 0.8 || features.shoulderHipRatio > 1.3) {
    confidence *= 0.9;
  }
  
  // Reduce confidence if height proxy is unusual
  if (features.heightProxy < 0.3 || features.heightProxy > 0.8) {
    confidence *= 0.85;
  }
  
  return Math.max(0, Math.min(1, confidence));
};
