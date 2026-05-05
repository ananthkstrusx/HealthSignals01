/**
 * Arrhythmia Suppression Gate
 * Section E: Arrhythmia Suppression Logic (NOT Detection)
 * 
 * IMPORTANT: VitalFusion AI does not diagnose arrhythmia.
 * It suppresses HR/HRV when rhythm integrity is broken.
 * 
 * E1: Beat Regularity Gate (IBI irregularity)
 * E2: Multi-Beat Consistency Requirement
 * E3: User-Safe Messaging Trigger (Non-diagnostic)
 */

export interface ArrhythmiaSuppressionResult {
  shouldSuppressHR: boolean;
  shouldSuppressHRV: boolean;
  ibiCoefficientOfVariation: number;
  suddenJumpCount: number;
  consecutiveValidBeats: number;
  logReason: 'arrhythmia_like_irregularity' | 'insufficient_rhythm_consistency' | 'rhythm_regular';
  userMessage?: string;
  details: {
    cvExceedsThreshold: boolean;
    insufficientConsecutiveBeats: boolean;
    maxConsecutive: number;
    meanIbi: number;
  };
}

/**
 * Arrhythmia suppression thresholds from specification
 * 
 * E1: ibi_coefficient_of_variation > 0.35 → suppress
 * E2: consecutive_valid_beats >= 10 required
 */
export const ARRHYTHMIA_SUPPRESSION_THRESHOLDS = {
  // E1: Beat Regularity Gate
  MAX_IBI_CV: 0.35,                    // Coefficient of variation threshold
  SUDDEN_IBI_JUMP_THRESHOLD_MS: 300,   // ~50% jump from typical IBI
  
  // E2: Multi-Beat Consistency Requirement  
  MIN_CONSECUTIVE_VALID_BEATS: 10,     // Minimum consecutive regular beats
  
  // IBI jump tolerance for consecutive beat counting (25% of mean)
  IBI_JUMP_TOLERANCE_FRACTION: 0.25
} as const;

/**
 * User-safe messaging for arrhythmia-like suppression (E3)
 * Non-diagnostic, non-alarming
 */
export const ARRHYTHMIA_USER_MESSAGE = "Reading could not be confirmed. Please try again.";

/**
 * Check for arrhythmia-like irregularity and suppress HR/HRV if detected
 * 
 * This is NOT arrhythmia detection - it's suppression of unreliable readings
 * when rhythm integrity cannot be confirmed.
 * 
 * @param ibiIntervalsMs - Inter-beat intervals in milliseconds
 * @returns Suppression result with reason and optional user message
 */
export function checkArrhythmiaLikeSuppression(
  ibiIntervalsMs: number[]
): ArrhythmiaSuppressionResult {
  // Insufficient data - cannot validate
  if (ibiIntervalsMs.length < 3) {
    return {
      shouldSuppressHR: true,
      shouldSuppressHRV: true,
      ibiCoefficientOfVariation: 1.0,
      suddenJumpCount: 0,
      consecutiveValidBeats: 0,
      logReason: 'insufficient_rhythm_consistency',
      userMessage: ARRHYTHMIA_USER_MESSAGE,
      details: {
        cvExceedsThreshold: true,
        insufficientConsecutiveBeats: true,
        maxConsecutive: 0,
        meanIbi: 0
      }
    };
  }
  
  // Calculate mean IBI
  const meanIbi = ibiIntervalsMs.reduce((a, b) => a + b, 0) / ibiIntervalsMs.length;
  
  // E1: Calculate IBI coefficient of variation (CV = std / mean)
  const variance = ibiIntervalsMs.reduce(
    (sum, ibi) => sum + Math.pow(ibi - meanIbi, 2), 0
  ) / ibiIntervalsMs.length;
  const stdDev = Math.sqrt(variance);
  const cv = meanIbi > 0 ? stdDev / meanIbi : 1.0;
  
  // E1: Count sudden IBI jumps (> threshold)
  let suddenJumps = 0;
  for (let i = 1; i < ibiIntervalsMs.length; i++) {
    const jump = Math.abs(ibiIntervalsMs[i] - ibiIntervalsMs[i - 1]);
    if (jump > ARRHYTHMIA_SUPPRESSION_THRESHOLDS.SUDDEN_IBI_JUMP_THRESHOLD_MS) {
      suddenJumps++;
    }
  }
  
  // E2: Count consecutive valid beats (within tolerance of mean)
  const jumpTolerance = meanIbi * ARRHYTHMIA_SUPPRESSION_THRESHOLDS.IBI_JUMP_TOLERANCE_FRACTION;
  let maxConsecutive = 0;
  let currentConsecutive = 1; // Start with 1 (first beat)
  
  for (let i = 1; i < ibiIntervalsMs.length; i++) {
    const jump = Math.abs(ibiIntervalsMs[i] - ibiIntervalsMs[i - 1]);
    if (jump <= jumpTolerance) {
      currentConsecutive++;
      maxConsecutive = Math.max(maxConsecutive, currentConsecutive);
    } else {
      currentConsecutive = 1; // Reset on jump
    }
  }
  maxConsecutive = Math.max(maxConsecutive, currentConsecutive);
  
  // Evaluate suppression conditions
  const cvExceedsThreshold = cv > ARRHYTHMIA_SUPPRESSION_THRESHOLDS.MAX_IBI_CV;
  const insufficientConsecutiveBeats = maxConsecutive < ARRHYTHMIA_SUPPRESSION_THRESHOLDS.MIN_CONSECUTIVE_VALID_BEATS;
  
  // Determine if suppression is needed
  const shouldSuppress = cvExceedsThreshold || insufficientConsecutiveBeats;
  
  // Determine log reason
  let logReason: ArrhythmiaSuppressionResult['logReason'];
  if (cvExceedsThreshold) {
    logReason = 'arrhythmia_like_irregularity';
  } else if (insufficientConsecutiveBeats) {
    logReason = 'insufficient_rhythm_consistency';
  } else {
    logReason = 'rhythm_regular';
  }
  
  // Log result
  if (shouldSuppress) {
    console.log(`🚫 [ARRHYTHMIA_GATE] Suppressing HR/HRV:`, {
      reason: logReason,
      cv: cv.toFixed(3),
      cvThreshold: ARRHYTHMIA_SUPPRESSION_THRESHOLDS.MAX_IBI_CV,
      consecutiveBeats: maxConsecutive,
      minRequired: ARRHYTHMIA_SUPPRESSION_THRESHOLDS.MIN_CONSECUTIVE_VALID_BEATS,
      suddenJumps
    });
  } else {
    console.log(`✅ [ARRHYTHMIA_GATE] Rhythm regular:`, {
      cv: cv.toFixed(3),
      consecutiveBeats: maxConsecutive,
      suddenJumps
    });
  }
  
  return {
    shouldSuppressHR: shouldSuppress,
    shouldSuppressHRV: shouldSuppress,
    ibiCoefficientOfVariation: cv,
    suddenJumpCount: suddenJumps,
    consecutiveValidBeats: maxConsecutive,
    logReason,
    userMessage: shouldSuppress ? ARRHYTHMIA_USER_MESSAGE : undefined,
    details: {
      cvExceedsThreshold,
      insufficientConsecutiveBeats,
      maxConsecutive,
      meanIbi
    }
  };
}

/**
 * Calculate IBI intervals from peak indices
 * Helper function for arrhythmia suppression gate
 */
export function calculateIBIsFromPeaks(peakIndices: number[], fps: number): number[] {
  const msPerSample = 1000 / fps;
  const ibis: number[] = [];
  
  for (let i = 1; i < peakIndices.length; i++) {
    const ibi = (peakIndices[i] - peakIndices[i - 1]) * msPerSample;
    ibis.push(ibi);
  }
  
  return ibis;
}
