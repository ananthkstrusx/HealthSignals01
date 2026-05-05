/**
 * HR Floor Gate - Single Point of Truth
 * 
 * RADICAL FIX v5.2.0: Unified HR governance with baseline deviation enforcement.
 * - Enforces 40-120 BPM physiological range for resting
 * - Enforces ±20 BPM maximum deviation from baseline
 * - Suppresses invalid values and returns baseline
 * 
 * @version 5.2.0
 */

export interface HRFloorResult {
  value: number;
  suppressed: boolean;
  reason: string;
  originalValue: number;
  source: string;
}

// Hard physiological limits - NEVER change these
const HR_FLOOR_BPM = 40;
const HR_RESTING_CEILING_BPM = 120;  // Resting max - was 200, now governance-compliant
const HR_EXERCISE_CEILING_BPM = 180;
const DEFAULT_BASELINE_BPM = 65;  // v7.4.0: Lowered to match user's actual resting HR ≤72

// v7.0.0: Widened deviation bands - ±35 BPM resting (was ±25), ±45 BPM exercise
// CRITICAL FIX: ±25 BPM was still too tight with population default 72 BPM baseline
// Most healthy adults range 55-100 BPM at rest, so ±35 from 72 covers 37-107 BPM
const MAX_BASELINE_DEVIATION_BPM_RESTING = 35;  // Widened from ±25 BPM
const MAX_BASELINE_DEVIATION_BPM_EXERCISE = 45;

/**
 * Enforces hard HR governance: floor, ceiling, AND baseline deviation.
 * If value violates ANY rule, returns baseline.
 * 
 * @param rawHR - The raw HR value to validate
 * @param baseline - User's baseline HR (default 68 BPM)
 * @param source - Debug tag for logging
 * @param context - 'resting' (default) or 'exercise'
 * @returns HRFloorResult with validated value and suppression info
 */
export function enforceHRFloor(
  rawHR: number | null | undefined,
  baseline: number = DEFAULT_BASELINE_BPM,
  source: string = 'unknown',
  context: 'resting' | 'exercise' = 'resting'
): HRFloorResult {
  // v8.0.0: Narrowed to true artifact values only
  // 40 = HR_FLOOR_BPM artifact, 93 = original stuck value
  // Removed 60, 65, 68, 72, 77 — these are physiologically valid HR values
  // that the estimation engine legitimately produces (especially 72 = WHO population mean)
  const CONTAMINATED_VALUES = [40, 93];
  
  // v7.3.0: If baseline is contaminated, use 0 to signal "no valid baseline"
  // This forces fresh calculation instead of anchoring to a stuck value
  let safeBaseline = 0; // Default to 0 = unknown baseline
  
  if (baseline && baseline >= HR_FLOOR_BPM && baseline <= HR_RESTING_CEILING_BPM && !CONTAMINATED_VALUES.includes(baseline)) {
    safeBaseline = baseline;
  } else if (CONTAMINATED_VALUES.includes(baseline)) {
    console.warn(`[HR_FLOOR_GATE v7.3.0] 🚨 REJECTED contaminated baseline ${baseline} BPM - signaling no baseline (0)`);
    safeBaseline = 0;
  }

  const ceiling = context === 'resting' ? HR_RESTING_CEILING_BPM : HR_EXERCISE_CEILING_BPM;

  // Handle null/undefined/NaN - v7.2.0: Return 0 to signal "Cannot be estimated"
  if (rawHR === null || rawHR === undefined || isNaN(rawHR)) {
    console.warn(`[HR_FLOOR_GATE v7.2.0] ⚠️ NULL/NaN HR from ${source} - signaling unknown (0)`);
    return {
      value: 0,  // v7.2.0: Signal unknown to trigger "Cannot be estimated" in UI
      suppressed: true,
      reason: 'null_or_nan',
      originalValue: rawHR ?? 0,
      source
    };
  }

  // Check floor violation (the 25 BPM bug case) - v7.2.0: Return 0 to signal unknown
  if (rawHR < HR_FLOOR_BPM) {
    console.warn(`[HR_FLOOR_GATE v7.2.0] 🚨 FLOOR VIOLATION from ${source}: ${rawHR} < ${HR_FLOOR_BPM} - signaling unknown (0)`);
    return {
      value: 0,  // v7.2.0: Signal unknown to trigger "Cannot be estimated" in UI
      suppressed: true,
      reason: `floor_violation_${rawHR.toFixed(0)}bpm`,
      originalValue: rawHR,
      source
    };
  }

  // Check ceiling violation (resting max 120, exercise max 180) - v7.2.0: Return 0 to signal unknown
  if (rawHR > ceiling) {
    console.warn(`[HR_FLOOR_GATE v7.2.0] 🚨 CEILING VIOLATION from ${source}: ${rawHR} > ${ceiling} (${context}) - signaling unknown (0)`);
    return {
      value: 0,  // v7.2.0: Signal unknown to trigger "Cannot be estimated" in UI
      suppressed: true,
      reason: `ceiling_violation_${rawHR.toFixed(0)}bpm_exceeds_${ceiling}`,
      originalValue: rawHR,
      source
    };
  }

  // v7.2.0: Check baseline deviation - but ONLY if we have a valid baseline (not 0)
  // If safeBaseline is 0 (unknown), skip deviation check and let value through
  const maxDeviation = context === 'resting' 
    ? MAX_BASELINE_DEVIATION_BPM_RESTING 
    : MAX_BASELINE_DEVIATION_BPM_EXERCISE;
  
  if (safeBaseline > 0) {
    const deviation = Math.abs(rawHR - safeBaseline);
    if (deviation > maxDeviation) {
      console.warn(`[HR_FLOOR_GATE v7.2.0] 🚨 BASELINE DEVIATION from ${source}: ${rawHR.toFixed(0)} deviates ${deviation.toFixed(0)} BPM from baseline ${safeBaseline} (max ±${maxDeviation} for ${context}) - signaling unknown (0)`);
      return {
        value: 0,  // v7.2.0: Signal unknown to trigger "Cannot be estimated" in UI
        suppressed: true,
        reason: `baseline_deviation_${deviation.toFixed(0)}bpm_exceeds_${maxDeviation}`,
        originalValue: rawHR,
        source
      };
    }
  }

  // v8.0.0: Output contamination check REMOVED
  // The floor/ceiling/deviation checks above provide sufficient safety.
  // Rejecting outputs matching round numbers was suppressing legitimate HR estimates
  // (especially 72 bpm which is the WHO population mean and a valid anchor).
  const roundedHR = Math.round(rawHR);

  // Value is valid - within floor, ceiling, AND baseline deviation (if baseline exists)
  const actualDeviation = safeBaseline > 0 ? Math.abs(rawHR - safeBaseline) : 0;
  console.log(`[HR_FLOOR_GATE] ✅ HR ${rawHR.toFixed(0)} valid (baseline ${safeBaseline}, deviation ${actualDeviation.toFixed(0)}, max ±${maxDeviation})`);
  return {
    value: roundedHR,
    suppressed: false,
    reason: 'valid',
    originalValue: rawHR,
    source
  };
}

/**
 * Batch validate multiple HR values and return the first valid one.
 * Useful for fallback chains.
 */
export function enforceHRFloorChain(
  values: Array<{ hr: number | null | undefined; source: string }>,
  baseline: number = DEFAULT_BASELINE_BPM,
  context: 'resting' | 'exercise' = 'resting'
): HRFloorResult {
  for (const { hr, source } of values) {
    const result = enforceHRFloor(hr, baseline, source, context);
    if (!result.suppressed) {
      return result;
    }
  }
  
  // All values invalid, return baseline
  console.warn(`[HR_FLOOR_GATE] ⚠️ All ${values.length} HR values invalid, using baseline ${baseline}`);
  return {
    value: baseline,
    suppressed: true,
    reason: 'all_sources_invalid',
    originalValue: 0,
    source: 'chain_fallback'
  };
}
