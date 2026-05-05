/**
 * 🧭 SpectraSense_Baseline_Confidence_Controller
 * 
 * Computes and enforces baseline confidence scoring.
 * 
 * CONFIDENCE RULES:
 * - Confidence score ∈ [0,100]
 * - Confidence < 60 → suppress outputs
 * - Confidence 60–80 → bounded outputs
 * - Confidence ≥ 80 → normal operation
 * 
 * Confidence is internal and not displayed numerically.
 */

import { secureLog } from '@/utils/secureLogger';

// ═══════════════════════════════════════════════════════════════════════════
// CONFIDENCE THRESHOLDS
// ═══════════════════════════════════════════════════════════════════════════

export const CONFIDENCE_THRESHOLDS = {
  /** Below this → suppress all outputs */
  SUPPRESS_THRESHOLD: 60,
  
  /** Between SUPPRESS and NORMAL → bounded outputs */
  BOUNDED_THRESHOLD: 80,
  
  /** Above this → normal operation */
  NORMAL_THRESHOLD: 80,
};

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export type ConfidenceLevel = 'SUPPRESSED' | 'BOUNDED' | 'NORMAL';

export interface ConfidenceFactors {
  /** Signal quality from rPPG (0-1) */
  signalQuality: number;
  
  /** Baseline match score (0-1) */
  baselineMatch: number;
  
  /** Temporal consistency (0-1) */
  temporalConsistency: number;
  
  /** Perfusion index (0-1) */
  perfusionIndex: number;
  
  /** Resting state confidence (0-1) */
  restingStateConfidence: number;
}

export interface ConfidenceResult {
  /** Raw confidence score 0-100 */
  score: number;
  
  /** Confidence level for output control */
  level: ConfidenceLevel;
  
  /** Whether outputs should be shown */
  showOutput: boolean;
  
  /** Whether outputs should be bounded */
  boundOutput: boolean;
  
  /** Internal message (not user-facing) */
  internalReason: string;
}

export interface BoundedOutput {
  value: number;
  originalValue: number;
  wasBounded: boolean;
  boundReason: string | null;
}

// ═══════════════════════════════════════════════════════════════════════════
// CONFIDENCE WEIGHTS
// ═══════════════════════════════════════════════════════════════════════════

const CONFIDENCE_WEIGHTS = {
  signalQuality: 0.30,
  baselineMatch: 0.25,
  temporalConsistency: 0.20,
  perfusionIndex: 0.15,
  restingStateConfidence: 0.10,
};

// ═══════════════════════════════════════════════════════════════════════════
// BASELINE CONFIDENCE CONTROLLER
// ═══════════════════════════════════════════════════════════════════════════

export class BaselineConfidenceController {
  /**
   * Compute confidence score from factors
   * 
   * CRITICAL: Confidence is internal and not displayed numerically to users
   */
  computeConfidence(factors: ConfidenceFactors): ConfidenceResult {
    // Weighted sum of all factors (each 0-1, result 0-1)
    const rawScore = 
      factors.signalQuality * CONFIDENCE_WEIGHTS.signalQuality +
      factors.baselineMatch * CONFIDENCE_WEIGHTS.baselineMatch +
      factors.temporalConsistency * CONFIDENCE_WEIGHTS.temporalConsistency +
      factors.perfusionIndex * CONFIDENCE_WEIGHTS.perfusionIndex +
      factors.restingStateConfidence * CONFIDENCE_WEIGHTS.restingStateConfidence;
    
    // Scale to 0-100
    const score = Math.round(Math.min(100, Math.max(0, rawScore * 100)));
    
    // Determine level and output rules
    let level: ConfidenceLevel;
    let showOutput: boolean;
    let boundOutput: boolean;
    let internalReason: string;
    
    if (score < CONFIDENCE_THRESHOLDS.SUPPRESS_THRESHOLD) {
      level = 'SUPPRESSED';
      showOutput = false;
      boundOutput = false;
      internalReason = `Confidence ${score} < ${CONFIDENCE_THRESHOLDS.SUPPRESS_THRESHOLD}: outputs suppressed`;
    } else if (score < CONFIDENCE_THRESHOLDS.BOUNDED_THRESHOLD) {
      level = 'BOUNDED';
      showOutput = true;
      boundOutput = true;
      internalReason = `Confidence ${score} in bounded range: outputs restricted`;
    } else {
      level = 'NORMAL';
      showOutput = true;
      boundOutput = false;
      internalReason = `Confidence ${score} >= ${CONFIDENCE_THRESHOLDS.NORMAL_THRESHOLD}: normal operation`;
    }
    
    secureLog.log('🧭 Confidence computed', {
      score,
      level,
      factors: {
        signalQuality: factors.signalQuality.toFixed(2),
        baselineMatch: factors.baselineMatch.toFixed(2),
      },
    });
    
    return {
      score,
      level,
      showOutput,
      boundOutput,
      internalReason,
    };
  }
  
  /**
   * Apply bounding to output value when in BOUNDED confidence level
   * 
   * Bounded outputs are constrained to ±10% of baseline
   */
  applyBounding(
    value: number,
    baseline: number,
    confidenceResult: ConfidenceResult
  ): BoundedOutput {
    if (!confidenceResult.boundOutput) {
      return {
        value,
        originalValue: value,
        wasBounded: false,
        boundReason: null,
      };
    }
    
    // Bound to ±10% of baseline
    const boundPercent = 0.10;
    const lowerBound = baseline * (1 - boundPercent);
    const upperBound = baseline * (1 + boundPercent);
    
    let boundedValue = value;
    let wasBounded = false;
    let boundReason: string | null = null;
    
    if (value < lowerBound) {
      boundedValue = lowerBound;
      wasBounded = true;
      boundReason = 'Value bounded to minimum (confidence in bounded range)';
    } else if (value > upperBound) {
      boundedValue = upperBound;
      wasBounded = true;
      boundReason = 'Value bounded to maximum (confidence in bounded range)';
    }
    
    if (wasBounded) {
      secureLog.log('📏 Output bounded', {
        original: value,
        bounded: boundedValue,
        baseline,
      });
    }
    
    return {
      value: boundedValue,
      originalValue: value,
      wasBounded,
      boundReason,
    };
  }
  
  /**
   * Quick check if outputs should be suppressed
   */
  shouldSuppressOutput(factors: ConfidenceFactors): boolean {
    const result = this.computeConfidence(factors);
    return !result.showOutput;
  }
  
  /**
   * Quick check if outputs should be bounded
   */
  shouldBoundOutput(factors: ConfidenceFactors): boolean {
    const result = this.computeConfidence(factors);
    return result.boundOutput;
  }
  
  /**
   * Get confidence level without full computation (for display logic)
   * Returns level only - never the numeric score
   */
  getConfidenceLevel(factors: ConfidenceFactors): ConfidenceLevel {
    const result = this.computeConfidence(factors);
    return result.level;
  }
  
  /**
   * ENFORCEMENT: Validate that confidence allows output
   * Returns false if outputs must be suppressed
   */
  validateOutputAllowed(factors: ConfidenceFactors): {
    allowed: boolean;
    level: ConfidenceLevel;
    requiresBounding: boolean;
  } {
    const result = this.computeConfidence(factors);
    return {
      allowed: result.showOutput,
      level: result.level,
      requiresBounding: result.boundOutput,
    };
  }
}

// Export singleton instance
export const baselineConfidenceController = new BaselineConfidenceController();
