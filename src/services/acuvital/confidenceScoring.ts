/**
 * AcuVital Confidence Scoring Service
 * 
 * Computes per-metric confidence based on:
 * - Signal Quality Index (SQI)
 * - Calibration status
 * - Bias check results
 * - Temporal stability
 */

export interface ConfidenceFactors {
  sqi: number;           // Signal quality (0-1)
  calibrated: boolean;   // Has calibration data
  biasChecked: boolean;  // Passed bias validation
  temporalStability: number; // Stability over time (0-1)
  pathologicalSafe: boolean; // Not in dangerous range
}

export interface ConfidenceResult {
  score: number;          // Final confidence (0-1)
  factors: ConfidenceFactors;
  penaltyReasons: string[];
}

const WEIGHTS = {
  sqi: 0.35,
  calibration: 0.20,
  bias: 0.15,
  temporal: 0.20,
  pathological: 0.10,
};

/**
 * Compute confidence score for a metric
 */
export function computeConfidence(factors: ConfidenceFactors): ConfidenceResult {
  const penaltyReasons: string[] = [];
  
  // Start with SQI as base
  let score = factors.sqi * WEIGHTS.sqi;
  
  // Calibration bonus
  if (factors.calibrated) {
    score += WEIGHTS.calibration;
  } else {
    penaltyReasons.push('No calibration data');
    score += WEIGHTS.calibration * 0.5; // Partial credit
  }
  
  // Bias check
  if (factors.biasChecked) {
    score += WEIGHTS.bias;
  } else {
    penaltyReasons.push('Bias check not performed');
    score += WEIGHTS.bias * 0.3;
  }
  
  // Temporal stability
  score += factors.temporalStability * WEIGHTS.temporal;
  if (factors.temporalStability < 0.5) {
    penaltyReasons.push('Low temporal stability');
  }
  
  // Pathological safety
  if (factors.pathologicalSafe) {
    score += WEIGHTS.pathological;
  } else {
    penaltyReasons.push('Pathological range detected');
    // Critical penalty - reduce overall score
    score *= 0.5;
  }
  
  // Normalize to 0-1 range
  score = Math.max(0, Math.min(1, score));
  
  return {
    score,
    factors,
    penaltyReasons,
  };
}

/**
 * Compute default confidence for a new metric
 */
export function getDefaultConfidence(sqi: number): ConfidenceResult {
  return computeConfidence({
    sqi,
    calibrated: false,
    biasChecked: true,
    temporalStability: 0.5, // Neutral starting point
    pathologicalSafe: true,
  });
}

/**
 * Apply confidence decay over time without recalibration
 */
export function applyConfidenceDecay(
  currentConfidence: number, 
  hoursSinceCalibration: number
): number {
  // Decay rate: lose ~5% confidence per day without recalibration
  const decayRate = 0.002; // per hour
  const decay = Math.exp(-decayRate * hoursSinceCalibration);
  return currentConfidence * decay;
}

/**
 * Boost confidence after successful calibration
 */
export function applyCalibrationBoost(currentConfidence: number): number {
  // Boost by 20%, capped at 1.0
  return Math.min(1, currentConfidence * 1.2);
}
