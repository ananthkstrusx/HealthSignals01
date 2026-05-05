/**
 * Facial Tension Analyzer
 * id: spectrasense.hr.facial_tension_analyzer
 * 
 * Derives facial tension score from real OD signal dynamics and face detection confidence.
 * Used by the Rest State Gate to validate true resting state.
 * 
 * Formulae:
 * 1. Micro-Expression Energy: High-frequency OD acceleration (muscle tension)
 * 2. Facial Jitter: Face detection confidence variance
 * 3. Expression Variability: OD signal coefficient of variation
 */

import { RAW_GOVERNOR_IDS, RAW_LOG_REASONS } from './types';

// ════════════════════════════════════════════════════════════════════════
// THRESHOLDS
// ════════════════════════════════════════════════════════════════════════

export const FACIAL_TENSION_THRESHOLDS = {
  // Tension is considered high above this value (0-1 scale)
  MAX_TENSION: 0.15,
  // Micro-expression energy normalization factor
  MICRO_EXPRESSION_SCALE: 0.01,
  // Facial jitter coefficient of variation scale factor
  JITTER_SCALE: 5.0,
  // Expression variability coefficient of variation scale factor
  EXPRESSION_VAR_SCALE: 3.0,
  // Weights for combined tension score
  WEIGHT_MICRO_EXPRESSION: 0.40,
  WEIGHT_FACIAL_JITTER: 0.35,
  WEIGHT_EXPRESSION_VAR: 0.25,
  // Minimum history required for jitter calculation
  MIN_CONFIDENCE_HISTORY: 10,
  // Maximum history to keep for jitter
  MAX_CONFIDENCE_HISTORY: 90  // ~3 seconds at 30fps
};

// ════════════════════════════════════════════════════════════════════════
// TYPES
// ════════════════════════════════════════════════════════════════════════

export interface FacialTensionResult {
  tensionScore: number;           // 0-1 (0=relaxed, 1=tense)
  microExpressionEnergy: number;  // High-freq OD variance (0-1)
  facialJitter: number;           // Face detection confidence variance (0-1)
  expressionVariability: number;  // OD signal coefficient of variation (0-1)
  passed: boolean;                // tensionScore < threshold
  threshold: number;
  logReason: string;
}

// ════════════════════════════════════════════════════════════════════════
// MODULE STATE
// ════════════════════════════════════════════════════════════════════════

let faceConfidenceHistory: number[] = [];

// ════════════════════════════════════════════════════════════════════════
// FORMULA 1: Micro-Expression Energy (High-Frequency Component)
// ════════════════════════════════════════════════════════════════════════

/**
 * Compute micro-expression energy from green channel second derivative.
 * Muscle tension (jaw clenching, brow furrows) creates high-frequency
 * acceleration in the OD signal.
 * 
 * Formula: energy = Σ(G[i] - 2*G[i-1] + G[i-2])² / N
 * Normalized to 0-1 range
 */
function computeMicroExpressionEnergy(greenChannel: number[]): number {
  if (greenChannel.length < 3) return 0;
  
  let energy = 0;
  for (let i = 2; i < greenChannel.length; i++) {
    // Second derivative (acceleration) of the signal
    const acceleration = greenChannel[i] - 2 * greenChannel[i - 1] + greenChannel[i - 2];
    energy += acceleration * acceleration;
  }
  energy /= Math.max(greenChannel.length - 2, 1);
  
  // Normalize to 0-1 (typical range 0-0.01)
  const normalized = Math.min(1, energy / FACIAL_TENSION_THRESHOLDS.MICRO_EXPRESSION_SCALE);
  
  return normalized;
}

// ════════════════════════════════════════════════════════════════════════
// FORMULA 2: Facial Jitter (Face Detection Confidence Variance)
// ════════════════════════════════════════════════════════════════════════

/**
 * Compute facial jitter from face detection confidence variance.
 * Higher variance = more facial movement = higher tension.
 * 
 * Formula: jitter = CV(confidence) * scale_factor
 * where CV = stdDev / mean
 */
function computeFacialJitter(confidenceHistory: number[]): number {
  if (confidenceHistory.length < FACIAL_TENSION_THRESHOLDS.MIN_CONFIDENCE_HISTORY) {
    return 0;
  }
  
  const mean = confidenceHistory.reduce((a, b) => a + b, 0) / confidenceHistory.length;
  if (mean < 0.1) return 1; // Very low confidence = high jitter
  
  const variance = confidenceHistory.reduce((sum, val) => 
    sum + Math.pow(val - mean, 2), 0) / confidenceHistory.length;
  const stdDev = Math.sqrt(variance);
  const cv = stdDev / mean;
  
  // Scale and clamp to 0-1
  return Math.min(1, cv * FACIAL_TENSION_THRESHOLDS.JITTER_SCALE);
}

// ════════════════════════════════════════════════════════════════════════
// FORMULA 3: Expression Variability (OD Signal CV)
// ════════════════════════════════════════════════════════════════════════

/**
 * Compute expression variability from OD signal coefficient of variation.
 * High variability = active facial expressions = tension.
 * 
 * Formula: variability = CV(signal) * scale_factor
 */
function computeExpressionVariability(greenChannel: number[]): number {
  if (greenChannel.length < 10) return 0;
  
  const mean = greenChannel.reduce((a, b) => a + b, 0) / greenChannel.length;
  if (Math.abs(mean) < 0.001) return 0;
  
  const variance = greenChannel.reduce((sum, val) => 
    sum + Math.pow(val - mean, 2), 0) / greenChannel.length;
  const stdDev = Math.sqrt(variance);
  const cv = stdDev / Math.abs(mean);
  
  // Scale and clamp to 0-1
  return Math.min(1, cv * FACIAL_TENSION_THRESHOLDS.EXPRESSION_VAR_SCALE);
}

// ════════════════════════════════════════════════════════════════════════
// COMBINED TENSION SCORE
// ════════════════════════════════════════════════════════════════════════

/**
 * Compute combined tension score from all indicators.
 * Weighted combination: 40% micro-expression, 35% jitter, 25% expression var
 */
function computeCombinedTensionScore(
  microExpressionEnergy: number,
  facialJitter: number,
  expressionVariability: number
): number {
  return (
    microExpressionEnergy * FACIAL_TENSION_THRESHOLDS.WEIGHT_MICRO_EXPRESSION +
    facialJitter * FACIAL_TENSION_THRESHOLDS.WEIGHT_FACIAL_JITTER +
    expressionVariability * FACIAL_TENSION_THRESHOLDS.WEIGHT_EXPRESSION_VAR
  );
}

// ════════════════════════════════════════════════════════════════════════
// MAIN ANALYZER FUNCTION
// ════════════════════════════════════════════════════════════════════════

/**
 * Analyze facial tension from OD signals and face confidence history.
 * Returns a tension score (0-1) and whether it passes the threshold.
 */
export function analyzeFacialTension(
  faceConfidenceHistoryInput: number[],
  greenChannel: number[]
): FacialTensionResult {
  // Use provided history or module-level state
  const history = faceConfidenceHistoryInput.length > 0 
    ? faceConfidenceHistoryInput 
    : faceConfidenceHistory;
  
  // Compute each component
  const microExpressionEnergy = computeMicroExpressionEnergy(greenChannel);
  const facialJitter = computeFacialJitter(history);
  const expressionVariability = computeExpressionVariability(greenChannel);
  
  // Compute combined score
  const tensionScore = computeCombinedTensionScore(
    microExpressionEnergy,
    facialJitter,
    expressionVariability
  );
  
  // Check against threshold
  const passed = tensionScore < FACIAL_TENSION_THRESHOLDS.MAX_TENSION;
  
  console.log(`🎭 [${RAW_GOVERNOR_IDS.FACIAL_TENSION_ANALYZER}] Tension analysis:`, {
    tensionScore: tensionScore.toFixed(3),
    microExpressionEnergy: microExpressionEnergy.toFixed(3),
    facialJitter: facialJitter.toFixed(3),
    expressionVariability: expressionVariability.toFixed(3),
    threshold: FACIAL_TENSION_THRESHOLDS.MAX_TENSION,
    passed,
    confidenceHistoryLength: history.length
  });
  
  return {
    tensionScore,
    microExpressionEnergy,
    facialJitter,
    expressionVariability,
    passed,
    threshold: FACIAL_TENSION_THRESHOLDS.MAX_TENSION,
    logReason: passed ? RAW_LOG_REASONS.REST_STATE_CONFIRMED : RAW_LOG_REASONS.FACIAL_TENSION_EXCEEDED
  };
}

// ════════════════════════════════════════════════════════════════════════
// STATE MANAGEMENT
// ════════════════════════════════════════════════════════════════════════

/**
 * Record face detection confidence for jitter tracking.
 * Called from the scan logic on each frame.
 */
export function recordFaceConfidence(confidence: number): void {
  faceConfidenceHistory.push(confidence);
  if (faceConfidenceHistory.length > FACIAL_TENSION_THRESHOLDS.MAX_CONFIDENCE_HISTORY) {
    faceConfidenceHistory.shift();
  }
}

/**
 * Get current face confidence history.
 */
export function getFaceConfidenceHistory(): number[] {
  return [...faceConfidenceHistory];
}

/**
 * Reset facial tension analyzer state.
 */
export function resetFacialTensionState(): void {
  faceConfidenceHistory = [];
  console.log(`🔄 [${RAW_GOVERNOR_IDS.FACIAL_TENSION_ANALYZER}] State reset`);
}
