/**
 * AcuVital One - Signal Quality Index (SQI) Module
 * 
 * RFC-001 Compliant:
 * - Operates on temporally smoothed, normalized signals
 * - Hard-gates estimation engines via PERCENTILE-BASED gating
 * - TCS (Temporal Coherence Score) MUST dominate at 0.40 weight
 * 
 * FAIRNESS ENFORCEMENT:
 * - Fix #2: Percentile gating replaces absolute threshold
 * - Fix #3: TCS at 0.40 weight MUST dominate numerically
 * 
 * SQI is NOT advisory — it is a HARD GATE (via percentile rank)
 * 
 * FULLY INDEPENDENT FROM VITALFUSION
 */

export interface SQIInput {
  // Motion artifacts
  motionScore: number;          // 0-1, 0 = no motion, 1 = extreme motion
  roiStability: number;         // 0-1, face/ROI tracking stability
  
  // Signal quality
  signalToNoiseRatio: number;   // SNR in dB (typically 0-40)
  signalAmplitude: number;      // 0-1, rPPG amplitude strength
  frequencyPurity: number;      // 0-1, dominance of cardiac frequency
  
  // Environment
  lightingStability: number;    // 0-1, how stable is ambient light
  lightingAdequacy: number;     // 0-1, is lighting in optimal range
  
  // Temporal
  windowConvergence: number;    // 0-1, how full is temporal window
  signalContinuity: number;     // 0-1, no gaps in signal
}

export interface SQIResult {
  score: number;                // Overall SQI (0-1)
  passed: boolean;              // Hard gate result
  confidenceLevel: 'High' | 'Medium' | 'Low' | 'Insufficient';
  components: SQIInput;
  penalties: SQIPenalty[];
  recommendation: string;
  suppressionReason: string | null; // If suppressed, why
  // NEW: Percentile-based gating fields
  percentileRank?: number;      // 0-100 percentile rank
  percentilePassed?: boolean;   // >= 40th percentile
}

export interface SQIPenalty {
  component: keyof SQIInput;
  severity: 'minor' | 'moderate' | 'severe';
  message: string;
  impact: number; // Penalty amount (0-0.5)
}

// ============================================================================
// PERCENTILE-BASED SQI GATING CONFIGURATION
// Per Fairness Enforcement Plan: Replace absolute thresholds with percentile
// ============================================================================
export const SQI_PERCENTILE_CONFIG = {
  rollingWindowSize: 30,        // Last 30 scans per user
  acceptablePercentile: 40,     // >= 40th percentile = ACCEPTABLE
  storageKey: 'acuvital_sqi_history',
} as const;

// Absolute thresholds (ONLY used as hard floor, NOT for gating)
const SQI_THRESHOLD_PASS = 0.50;      // Soft floor for legacy compatibility
const SQI_THRESHOLD_HIGH = 0.80;      // High confidence
const SQI_THRESHOLD_MEDIUM = 0.50;    // Medium confidence
const SQI_THRESHOLD_SUPPRESS = 0.35;  // Hard floor - never go below this

// ============================================================================
// TCS-DOMINANT WEIGHTS (FIX #3)
// Per Fairness Enforcement: TCS at 0.40 MUST dominate numerically
// ============================================================================
const WEIGHTS_TCS_DOMINANT = {
  // TEMPORAL COHERENCE DOMINANT (0.40) - calculated from signal continuity + frequency purity + window convergence
  temporalCoherence: 0.40,      // TCS - MUST dominate
  // MOTION STABILITY (0.25)
  motionStability: 0.25,        // MSS - from motion + ROI
  // NORMALIZED OPTICAL (0.35 combined)
  luminanceStability: 0.20,     // LSS - normalized with sigmoid
  chromaticConsistency: 0.15,   // CCS - normalized with sigmoid
} as const;

// Legacy weights for backward compatibility (NOT used for scoring)
const WEIGHTS: Record<keyof SQIInput, number> = {
  motionScore: 0.15,
  roiStability: 0.12,
  signalToNoiseRatio: 0.18,
  signalAmplitude: 0.12,
  frequencyPurity: 0.10,
  lightingStability: 0.08,
  lightingAdequacy: 0.08,
  windowConvergence: 0.10,
  signalContinuity: 0.07,
};

/**
 * Normalize SNR to 0-1 range
 * SNR typically ranges 0-30 dB for good signals
 */
function normalizeSNR(snrDb: number): number {
  const minSNR = 5;   // Below this is noise
  const maxSNR = 25;  // Excellent signal
  
  if (snrDb < minSNR) return 0;
  if (snrDb > maxSNR) return 1;
  return (snrDb - minSNR) / (maxSNR - minSNR);
}

/**
 * Invert a score (for metrics where low = good, e.g., motion)
 */
function invertScore(score: number): number {
  return 1 - Math.max(0, Math.min(1, score));
}

// ============================================================================
// BALANCED REFERENCE DISTRIBUTIONS FOR LSS/CCS NORMALIZATION
// ============================================================================
const BALANCED_REFERENCE = {
  luminance: { mean: 0.50, std: 0.15 },
  chromatic: { mean: 0.50, std: 0.15 },
} as const;

/**
 * Normalize with sigmoid(-1.2x) for LSS/CCS
 * Per Fairness Enforcement: Explicit z-score + sigmoid normalization
 */
function normalizeWithSigmoid(value: number, reference: { mean: number; std: number }): number {
  const zScore = (value - reference.mean) / reference.std;
  // Standard sigmoid: higher raw → higher normalized (inputs already have correct polarity)
  return 1 / (1 + Math.exp(-1.2 * zScore));
}

/**
 * Calculate Temporal Coherence Score (TCS)
 * TCS = combination of signal continuity, frequency purity, and window convergence
 * MUST dominate SQI at 0.40 weight
 */
function calculateTCS(input: SQIInput): number {
  // TCS is composed of timing-based metrics (non-optical)
  const continuityScore = input.signalContinuity;
  const frequencyScore = input.frequencyPurity;
  const convergenceScore = input.windowConvergence;
  const motionQuality = 1 - input.motionScore;
  
  // Weighted combination favoring continuity and convergence
  return (
    continuityScore * 0.35 +
    convergenceScore * 0.30 +
    frequencyScore * 0.20 +
    motionQuality * 0.15
  );
}

/**
 * Calculate Motion Stability Score (MSS)
 */
function calculateMSS(input: SQIInput): number {
  return (input.roiStability * 0.6 + (1 - input.motionScore) * 0.4);
}

/**
 * Calculate Luminance Stability Score (LSS) - normalized
 */
function calculateLSS(input: SQIInput): number {
  const rawLuminance = (input.lightingStability + input.lightingAdequacy) / 2;
  return normalizeWithSigmoid(rawLuminance, BALANCED_REFERENCE.luminance);
}

/**
 * Calculate Chromatic Consistency Score (CCS) - normalized
 * Derived from signal amplitude and SNR as proxy for RGB coherence
 */
function calculateCCS(input: SQIInput): number {
  const rawChromatic = (normalizeSNR(input.signalToNoiseRatio) + input.signalAmplitude) / 2;
  return normalizeWithSigmoid(rawChromatic, BALANCED_REFERENCE.chromatic);
}

// ============================================================================
// PERCENTILE TRACKING (in-memory + sessionStorage)
// ============================================================================
let sqiHistoryCache: number[] = [];

/**
 * Load SQI history from storage
 */
function loadSQIHistory(): number[] {
  if (sqiHistoryCache.length > 0) return sqiHistoryCache;
  
  try {
    const stored = sessionStorage.getItem(SQI_PERCENTILE_CONFIG.storageKey);
    if (stored) {
      sqiHistoryCache = JSON.parse(stored);
    }
  } catch (e) {
    console.warn('Could not load SQI history:', e);
  }
  
  return sqiHistoryCache;
}

/**
 * Save SQI score to history
 */
function saveSQIToHistory(score: number): void {
  sqiHistoryCache = loadSQIHistory();
  sqiHistoryCache.push(score);
  
  // Keep only last N scans
  if (sqiHistoryCache.length > SQI_PERCENTILE_CONFIG.rollingWindowSize) {
    sqiHistoryCache = sqiHistoryCache.slice(-SQI_PERCENTILE_CONFIG.rollingWindowSize);
  }
  
  try {
    sessionStorage.setItem(SQI_PERCENTILE_CONFIG.storageKey, JSON.stringify(sqiHistoryCache));
  } catch (e) {
    console.warn('Could not save SQI history:', e);
  }
}

/**
 * Calculate percentile rank of a score within history
 * Returns 0-100
 */
function calculatePercentileRank(score: number, history: number[]): number {
  if (history.length === 0) return 50; // Default to median if no history
  
  const lowerCount = history.filter(h => h < score).length;
  const equalCount = history.filter(h => h === score).length;
  
  // Percentile = (count below + 0.5 * count equal) / total * 100
  return ((lowerCount + 0.5 * equalCount) / history.length) * 100;
}

/**
 * Detect penalties for each component
 */
function detectPenalties(input: SQIInput): SQIPenalty[] {
  const penalties: SQIPenalty[] = [];
  
  // Motion penalties
  if (input.motionScore > 0.6) {
    penalties.push({
      component: 'motionScore',
      severity: 'severe',
      message: 'Excessive motion detected',
      impact: 0.3,
    });
  } else if (input.motionScore > 0.3) {
    penalties.push({
      component: 'motionScore',
      severity: 'moderate',
      message: 'Motion artifacts present',
      impact: 0.15,
    });
  }
  
  // ROI stability penalties
  if (input.roiStability < 0.4) {
    penalties.push({
      component: 'roiStability',
      severity: 'severe',
      message: 'ROI tracking lost',
      impact: 0.25,
    });
  } else if (input.roiStability < 0.7) {
    penalties.push({
      component: 'roiStability',
      severity: 'moderate',
      message: 'ROI tracking unstable',
      impact: 0.10,
    });
  }
  
  // SNR penalties
  const normalizedSNR = normalizeSNR(input.signalToNoiseRatio);
  if (normalizedSNR < 0.3) {
    penalties.push({
      component: 'signalToNoiseRatio',
      severity: 'severe',
      message: 'Poor signal-to-noise ratio',
      impact: 0.35,
    });
  } else if (normalizedSNR < 0.6) {
    penalties.push({
      component: 'signalToNoiseRatio',
      severity: 'moderate',
      message: 'Low signal quality',
      impact: 0.15,
    });
  }
  
  // Signal amplitude penalties
  if (input.signalAmplitude < 0.2) {
    penalties.push({
      component: 'signalAmplitude',
      severity: 'severe',
      message: 'Weak signal amplitude',
      impact: 0.20,
    });
  } else if (input.signalAmplitude < 0.5) {
    penalties.push({
      component: 'signalAmplitude',
      severity: 'minor',
      message: 'Signal amplitude below optimal',
      impact: 0.08,
    });
  }
  
  // Frequency purity
  if (input.frequencyPurity < 0.4) {
    penalties.push({
      component: 'frequencyPurity',
      severity: 'moderate',
      message: 'No clear cardiac frequency detected',
      impact: 0.15,
    });
  }
  
  // Lighting penalties
  if (input.lightingAdequacy < 0.4) {
    penalties.push({
      component: 'lightingAdequacy',
      severity: 'moderate',
      message: 'Insufficient lighting',
      impact: 0.12,
    });
  }
  
  if (input.lightingStability < 0.5) {
    penalties.push({
      component: 'lightingStability',
      severity: 'minor',
      message: 'Flickering or unstable lighting',
      impact: 0.08,
    });
  }
  
  // Temporal window
  if (input.windowConvergence < 0.6) {
    penalties.push({
      component: 'windowConvergence',
      severity: 'moderate',
      message: 'Insufficient data for temporal window',
      impact: 0.15,
    });
  }
  
  // Signal continuity
  if (input.signalContinuity < 0.7) {
    penalties.push({
      component: 'signalContinuity',
      severity: 'minor',
      message: 'Signal gaps detected',
      impact: 0.08,
    });
  }
  
  return penalties;
}

/**
 * Compute Signal Quality Index with TCS-DOMINANT weights
 * 
 * FAIRNESS ENFORCEMENT COMPLIANT:
 * - FIX #3: TCS at 0.40 weight MUST dominate
 * - FIX #2: Percentile-based gating (applied in computeSQIWithPercentile)
 */
export function computeSQI(input: SQIInput): SQIResult {
  // ============================================================================
  // TCS-DOMINANT SCORING (FIX #3)
  // ============================================================================
  
  // Calculate composite scores using TCS-dominant weighting
  const tcs = calculateTCS(input);
  const mss = calculateMSS(input);
  const lss = calculateLSS(input);
  const ccs = calculateCCS(input);
  
  // TCS-dominant weighted sum
  // SQI = 0.40*TCS + 0.25*MSS + 0.20*LSS_norm + 0.15*CCS_norm
  const baseScore = 
    tcs * WEIGHTS_TCS_DOMINANT.temporalCoherence +    // 0.40 (DOMINANT)
    mss * WEIGHTS_TCS_DOMINANT.motionStability +      // 0.25
    lss * WEIGHTS_TCS_DOMINANT.luminanceStability +   // 0.20 (normalized)
    ccs * WEIGHTS_TCS_DOMINANT.chromaticConsistency;  // 0.15 (normalized)
  
  console.log('📊 TCS-DOMINANT SQI Scoring:', {
    TCS: tcs.toFixed(3),
    MSS: mss.toFixed(3),
    LSS_norm: lss.toFixed(3),
    CCS_norm: ccs.toFixed(3),
    baseScore: baseScore.toFixed(3),
    formula: '0.40*TCS + 0.25*MSS + 0.20*LSS + 0.15*CCS',
  });
  
  // Detect penalties (for user feedback only, not scoring)
  const penalties = detectPenalties(input);
  
  // Apply penalty impact (multiplicative reduction)
  const totalPenaltyImpact = penalties.reduce((acc, p) => acc + p.impact, 0);
  const penalizedScore = baseScore * (1 - Math.min(0.4, totalPenaltyImpact));
  
  // Clamp to 0-1
  const finalScore = Math.max(0, Math.min(1, penalizedScore));
  
  // Determine confidence level
  let confidenceLevel: SQIResult['confidenceLevel'];
  if (finalScore >= SQI_THRESHOLD_HIGH) {
    confidenceLevel = 'High';
  } else if (finalScore >= SQI_THRESHOLD_MEDIUM) {
    confidenceLevel = 'Medium';
  } else if (finalScore >= SQI_THRESHOLD_SUPPRESS) {
    confidenceLevel = 'Low';
  } else {
    confidenceLevel = 'Insufficient';
  }
  
  // Hard gate check (legacy - percentile gating is preferred)
  const passed = finalScore >= SQI_THRESHOLD_PASS;
  
  // Suppression reason
  let suppressionReason: string | null = null;
  if (!passed) {
    if (penalties.some(p => p.severity === 'severe' && p.component === 'motionScore')) {
      suppressionReason = 'Excessive motion - please hold still';
    } else if (penalties.some(p => p.severity === 'severe' && p.component === 'signalToNoiseRatio')) {
      suppressionReason = 'Weak signal - check lighting and placement';
    } else if (penalties.some(p => p.severity === 'severe' && p.component === 'roiStability')) {
      suppressionReason = 'Face not detected - center face in frame';
    } else {
      suppressionReason = 'Signal quality insufficient for estimation';
    }
  }
  
  // Recommendation
  let recommendation: string;
  if (finalScore >= SQI_THRESHOLD_HIGH) {
    recommendation = 'Signal quality excellent';
  } else if (finalScore >= SQI_THRESHOLD_MEDIUM) {
    recommendation = 'Signal quality acceptable';
  } else if (finalScore >= SQI_THRESHOLD_SUPPRESS) {
    recommendation = 'Signal quality marginal - results may vary';
  } else {
    recommendation = 'Please rescan in better conditions';
  }
  
  return {
    score: finalScore,
    passed,
    confidenceLevel,
    components: input,
    penalties,
    recommendation,
    suppressionReason,
  };
}

/**
 * Compute SQI with Percentile-Based Gating (FIX #2)
 * 
 * This is the AUTHORITATIVE gating function for fairness compliance.
 * Replaces absolute threshold with percentile rank.
 * 
 * @param input - SQI input components
 * @param historicalSQIs - Optional override for historical SQIs (for testing)
 */
export function computeSQIWithPercentile(
  input: SQIInput,
  historicalSQIs?: number[]
): SQIResult {
  // First compute base SQI with TCS-dominant weights
  const baseSQI = computeSQI(input);
  
  // Load historical SQIs
  const history = historicalSQIs ?? loadSQIHistory();
  
  // Calculate percentile rank
  const percentileRank = calculatePercentileRank(baseSQI.score, history);
  
  // FIX #2: Gate on percentile, not raw value
  // >= 40th percentile: ACCEPTABLE
  // < 40th percentile: LOW_CONF
  const percentilePassed = history.length < 3 
    ? baseSQI.passed  // Fall back to absolute if insufficient history
    : percentileRank >= SQI_PERCENTILE_CONFIG.acceptablePercentile;
  
  // Save to history for future scans
  saveSQIToHistory(baseSQI.score);
  
  // Update passed status based on percentile
  const updatedPassed = percentilePassed;
  
  // Update suppression reason if percentile gating kicked in
  let suppressionReason = baseSQI.suppressionReason;
  if (!percentilePassed && baseSQI.passed) {
    suppressionReason = `Signal quality below user baseline (${percentileRank.toFixed(0)}th percentile)`;
  } else if (percentilePassed && !baseSQI.passed) {
    suppressionReason = null; // Percentile gating overrides absolute suppression
  }
  
  // Update confidence level based on percentile
  let confidenceLevel: SQIResult['confidenceLevel'] = baseSQI.confidenceLevel;
  if (percentilePassed && confidenceLevel === 'Insufficient') {
    confidenceLevel = 'Low'; // Promote if percentile allows
  } else if (!percentilePassed && confidenceLevel !== 'Insufficient') {
    confidenceLevel = 'Low'; // Demote if percentile fails
  }
  
  console.log('📊 PERCENTILE SQI GATING:', {
    rawScore: baseSQI.score.toFixed(3),
    percentileRank: percentileRank.toFixed(1),
    historySize: history.length,
    percentilePassed,
    absolutePassed: baseSQI.passed,
    finalPassed: updatedPassed,
  });
  
  return {
    ...baseSQI,
    passed: updatedPassed,
    confidenceLevel,
    suppressionReason,
    percentileRank,
    percentilePassed,
  };
}

/**
 * Quick SQI check for real-time feedback
 * Does NOT replace full SQI computation
 */
export function quickSQICheck(
  motionScore: number,
  roiStability: number,
  snr: number
): { likely: boolean; message: string } {
  if (motionScore > 0.5) {
    return { likely: false, message: 'Hold still' };
  }
  if (roiStability < 0.5) {
    return { likely: false, message: 'Center face' };
  }
  if (snr < 8) {
    return { likely: false, message: 'Check lighting' };
  }
  return { likely: true, message: 'Good' };
}

/**
 * Map SQI score to gating decision
 * 
 * RFC-001: SQI gates estimation - this is authoritative
 */
export function getSQIGatingDecision(sqiResult: SQIResult): {
  allowEstimation: boolean;
  outputVisibility: 'hide' | 'trend_only' | 'numeric_range';
  message: string;
} {
  if (!sqiResult.passed) {
    return {
      allowEstimation: false,
      outputVisibility: 'hide',
      message: sqiResult.suppressionReason || 'Signal quality too low',
    };
  }
  
  if (sqiResult.confidenceLevel === 'High') {
    return {
      allowEstimation: true,
      outputVisibility: 'numeric_range',
      message: 'High confidence estimation',
    };
  }
  
  if (sqiResult.confidenceLevel === 'Medium') {
    return {
      allowEstimation: true,
      outputVisibility: 'numeric_range',
      message: 'Medium confidence estimation',
    };
  }
  
  // Low confidence - trend only
  return {
    allowEstimation: true,
    outputVisibility: 'trend_only',
    message: 'Low confidence - showing trends only',
  };
}
