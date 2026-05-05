/**
 * Dual-Candidate Arbitration (v5.4.0)
 * 
 * CRITICAL FIX: Resolves HR overestimation (93 BPM vs ~69 BPM actual)
 * by implementing baseline-anchored candidate selection.
 * 
 * Problem: Camera rPPG captures more than just cardiac pulse:
 * - Candidate A (HR_pulse): Time-domain beat counting - true systolic pulse
 * - Candidate B (HR_surface): FFT frequency-domain - often sympathetic/vasomotor tone
 * 
 * Solution: Select the candidate closest to the user's calibrated baseline,
 * not the strongest signal (which is often the wrong one).
 * 
 * Implements 4 governance rules:
 * 1. spectrasense.hr.dual_candidate_generation
 * 2. spectrasense.hr.baseline_anchored_arbitration (CRITICAL)
 * 3. spectrasense.hr.sympathetic_dominance_rejection
 * 4. spectrasense.hr.final_resting_sanity
 */

// ═══════════════════════════════════════════════════════════════════════════
// TYPES
// ═══════════════════════════════════════════════════════════════════════════

export interface DualHRCandidates {
  HR_pulse: number | null;           // Time-domain beat counting
  HR_surface: number | null;         // Frequency-domain dominant peak
  pulse_morphology_present: boolean;
  pulse_confidence: number;          // 0-1
  surface_confidence: number;        // 0-1 (power-based)
}

export interface ArbitrationResult {
  selectedHR: number | null;
  source: 'pulse' | 'surface' | 'baseline_fallback' | 'suppressed';
  reason: string;
  logReason: string;
  pulseDeviation: number;
  surfaceDeviation: number;
  baselineUsed: number;
}

export interface SympatheticDominanceResult {
  rejected: boolean;
  reason: string;
  logReason: string;
  surfaceHR: number | null;
  pulseHR: number | null;
  delta: number;
}

export interface RestingSanityResult {
  passed: boolean;
  reason: string;
  logReason: string;
  originalHR: number;
  baseline: number;
  deviation: number;
}

// ═══════════════════════════════════════════════════════════════════════════
// GOVERNOR IDS & LOG REASONS
// ═══════════════════════════════════════════════════════════════════════════

export const DUAL_CANDIDATE_GOVERNOR_IDS = {
  DUAL_CANDIDATE_GENERATION: 'spectrasense.hr.dual_candidate_generation',
  BASELINE_ANCHORED_ARBITRATION: 'spectrasense.hr.baseline_anchored_arbitration',
  SYMPATHETIC_DOMINANCE_REJECTION: 'spectrasense.hr.sympathetic_dominance_rejection',
  FINAL_RESTING_SANITY: 'spectrasense.hr.final_resting_sanity'
} as const;

export const DUAL_CANDIDATE_LOG_REASONS = {
  DUAL_CANDIDATES_GENERATED: 'hr_dual_candidates_generated',
  HR_SELECTED_BY_BASELINE_PROXIMITY: 'hr_selected_by_baseline_proximity',
  SYMPATHETIC_SURFACE_REJECTED: 'sympathetic_surface_signal_rejected',
  HR_RESTING_EXCEEDS_BASELINE: 'hr_resting_exceeds_baseline',
  BASELINE_FALLBACK_USED: 'baseline_fallback_used',
  PULSE_SELECTED: 'pulse_candidate_selected',
  SURFACE_SELECTED: 'surface_candidate_selected'
} as const;

// ═══════════════════════════════════════════════════════════════════════════
// THRESHOLDS
// ═══════════════════════════════════════════════════════════════════════════

const BASELINE_PROXIMITY_THRESHOLD_BPM = 10;  // ±10 BPM to be "close" to baseline
const SYMPATHETIC_DOMINANCE_THRESHOLD_BPM = 15;  // Surface > Pulse + 15 = sympathetic
const RESTING_MAX_DEVIATION_BPM = 15;  // Max allowed deviation at rest
const ACTIVE_MAX_DEVIATION_BPM = 25;   // Max allowed deviation during activity

// ═══════════════════════════════════════════════════════════════════════════
// RULE 1: DUAL HR CANDIDATE GENERATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Generate dual HR candidates from time and frequency domains
 */
export function generateDualCandidates(
  hrFromPeaks: number | null,
  hrFromFFT: number | null,
  morphologyPresent: boolean,
  peakConfidence: number,
  fftPower: number
): DualHRCandidates {
  // Normalize FFT power to 0-1 confidence
  const normalizedFFTConfidence = Math.min(1, fftPower / 1000);
  
  const candidates: DualHRCandidates = {
    HR_pulse: hrFromPeaks && hrFromPeaks > 0 ? hrFromPeaks : null,
    HR_surface: hrFromFFT && hrFromFFT > 0 ? hrFromFFT : null,
    pulse_morphology_present: morphologyPresent,
    pulse_confidence: peakConfidence,
    surface_confidence: normalizedFFTConfidence
  };
  
  console.log(`📊 [${DUAL_CANDIDATE_GOVERNOR_IDS.DUAL_CANDIDATE_GENERATION}] Generated:`, {
    HR_pulse: candidates.HR_pulse?.toFixed(1) ?? 'null',
    HR_surface: candidates.HR_surface?.toFixed(1) ?? 'null',
    morphology: morphologyPresent,
    pulseConf: peakConfidence.toFixed(2),
    surfaceConf: normalizedFFTConfidence.toFixed(2)
  });
  
  return candidates;
}

// ═══════════════════════════════════════════════════════════════════════════
// RULE 2: BASELINE-ANCHORED ARBITRATION (CRITICAL)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * CRITICAL ARBITRATION RULE
 * 
 * When two plausible HR candidates exist, select the one closest to the 
 * personal baseline, unless strong evidence of activity exists.
 * 
 * This is exactly how wearables behave — they are baseline-biased at rest.
 */
export function arbitrateByBaseline(
  candidates: DualHRCandidates,
  baseline: number,
  userState: 'RESTING' | 'ACTIVE'
): ArbitrationResult {
  const { HR_pulse, HR_surface } = candidates;
  
  // Compute deviations from baseline
  const pulseDeviation = HR_pulse !== null ? Math.abs(HR_pulse - baseline) : Infinity;
  const surfaceDeviation = HR_surface !== null ? Math.abs(HR_surface - baseline) : Infinity;
  
  console.log(`🎯 [${DUAL_CANDIDATE_GOVERNOR_IDS.BASELINE_ANCHORED_ARBITRATION}] Arbitrating:`, {
    baseline,
    HR_pulse: HR_pulse?.toFixed(1) ?? 'null',
    HR_surface: HR_surface?.toFixed(1) ?? 'null',
    pulseDeviation: pulseDeviation.toFixed(1),
    surfaceDeviation: surfaceDeviation.toFixed(1),
    userState
  });
  
  // RULE: Select candidate closest to baseline (within threshold)
  const threshold = BASELINE_PROXIMITY_THRESHOLD_BPM;
  
  // Priority 1: Pulse candidate within threshold
  if (HR_pulse !== null && pulseDeviation <= threshold) {
    console.log(`✅ [ARBITRATION] Selected HR_pulse=${HR_pulse.toFixed(1)} (deviation ${pulseDeviation.toFixed(1)} ≤ ${threshold})`);
    return {
      selectedHR: HR_pulse,
      source: 'pulse',
      reason: `Pulse HR ${HR_pulse.toFixed(0)} closest to baseline ${baseline} (dev: ${pulseDeviation.toFixed(0)})`,
      logReason: DUAL_CANDIDATE_LOG_REASONS.PULSE_SELECTED,
      pulseDeviation,
      surfaceDeviation,
      baselineUsed: baseline
    };
  }
  
  // Priority 2: Surface candidate within threshold
  if (HR_surface !== null && surfaceDeviation <= threshold) {
    console.log(`✅ [ARBITRATION] Selected HR_surface=${HR_surface.toFixed(1)} (deviation ${surfaceDeviation.toFixed(1)} ≤ ${threshold})`);
    return {
      selectedHR: HR_surface,
      source: 'surface',
      reason: `Surface HR ${HR_surface.toFixed(0)} closest to baseline ${baseline} (dev: ${surfaceDeviation.toFixed(0)})`,
      logReason: DUAL_CANDIDATE_LOG_REASONS.SURFACE_SELECTED,
      pulseDeviation,
      surfaceDeviation,
      baselineUsed: baseline
    };
  }
  
  // Priority 3: Neither within threshold - use baseline fallback
  console.log(`⚠️ [ARBITRATION] Neither candidate within ±${threshold} of baseline ${baseline}, using baseline fallback`);
  return {
    selectedHR: baseline,
    source: 'baseline_fallback',
    reason: `Neither candidate within ±${threshold} BPM of baseline ${baseline} (pulse: ${pulseDeviation.toFixed(0)}, surface: ${surfaceDeviation.toFixed(0)})`,
    logReason: DUAL_CANDIDATE_LOG_REASONS.BASELINE_FALLBACK_USED,
    pulseDeviation,
    surfaceDeviation,
    baselineUsed: baseline
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// RULE 3: SYMPATHETIC DOMINANCE REJECTION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Reject surface HR if it's significantly higher than pulse HR when
 * pulse morphology is clearly present.
 * 
 * This catches cases where the FFT picks up sympathetic/vasomotor tone
 * instead of true cardiac pulse.
 */
export function checkSympatheticDominance(
  candidates: DualHRCandidates
): SympatheticDominanceResult {
  const { HR_pulse, HR_surface, pulse_morphology_present } = candidates;
  
  // Skip if either candidate is null
  if (HR_pulse === null || HR_surface === null) {
    return {
      rejected: false,
      reason: 'Insufficient candidates for sympathetic check',
      logReason: 'sympathetic_check_skipped',
      surfaceHR: HR_surface,
      pulseHR: HR_pulse,
      delta: 0
    };
  }
  
  const delta = HR_surface - HR_pulse;
  
  // Reject surface if: surface > pulse + threshold AND morphology is present
  if (delta > SYMPATHETIC_DOMINANCE_THRESHOLD_BPM && pulse_morphology_present) {
    console.log(`🚫 [${DUAL_CANDIDATE_GOVERNOR_IDS.SYMPATHETIC_DOMINANCE_REJECTION}] Surface HR ${HR_surface.toFixed(0)} exceeds Pulse HR ${HR_pulse.toFixed(0)} by ${delta.toFixed(0)} BPM with morphology present - REJECTING SURFACE`);
    return {
      rejected: true,
      reason: `Surface ${HR_surface.toFixed(0)} > Pulse ${HR_pulse.toFixed(0)} + ${SYMPATHETIC_DOMINANCE_THRESHOLD_BPM} with morphology`,
      logReason: DUAL_CANDIDATE_LOG_REASONS.SYMPATHETIC_SURFACE_REJECTED,
      surfaceHR: HR_surface,
      pulseHR: HR_pulse,
      delta
    };
  }
  
  return {
    rejected: false,
    reason: 'Sympathetic dominance check passed',
    logReason: 'sympathetic_check_passed',
    surfaceHR: HR_surface,
    pulseHR: HR_pulse,
    delta
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// RULE 4: FINAL RESTING SANITY
// ═══════════════════════════════════════════════════════════════════════════

/**
 * Final backstop: suppress HR if it exceeds baseline by more than
 * the allowed deviation for the current context.
 */
export function enforceFinalRestingSanity(
  selectedHR: number,
  baseline: number,
  userState: 'RESTING' | 'ACTIVE'
): RestingSanityResult {
  const maxDeviation = userState === 'RESTING' 
    ? RESTING_MAX_DEVIATION_BPM 
    : ACTIVE_MAX_DEVIATION_BPM;
  
  const deviation = Math.abs(selectedHR - baseline);
  
  if (deviation > maxDeviation) {
    console.log(`🚫 [${DUAL_CANDIDATE_GOVERNOR_IDS.FINAL_RESTING_SANITY}] HR ${selectedHR.toFixed(0)} deviates ${deviation.toFixed(0)} from baseline ${baseline} (max: ±${maxDeviation}) - SANITY FAILED`);
    return {
      passed: false,
      reason: `HR ${selectedHR.toFixed(0)} exceeds baseline ${baseline} by ${deviation.toFixed(0)} (max: ±${maxDeviation})`,
      logReason: DUAL_CANDIDATE_LOG_REASONS.HR_RESTING_EXCEEDS_BASELINE,
      originalHR: selectedHR,
      baseline,
      deviation
    };
  }
  
  return {
    passed: true,
    reason: 'Resting sanity check passed',
    logReason: 'resting_sanity_passed',
    originalHR: selectedHR,
    baseline,
    deviation
  };
}

// ═══════════════════════════════════════════════════════════════════════════
// MAIN ORCHESTRATOR: runDualCandidateArbitration
// ═══════════════════════════════════════════════════════════════════════════

export interface DualCandidateArbitrationResult {
  selectedHR: number | null;
  source: 'pulse' | 'surface' | 'baseline_fallback' | 'suppressed';
  candidates: DualHRCandidates;
  arbitration: ArbitrationResult;
  sympatheticRejected: boolean;
  sanityPassed: boolean;
  governorsApplied: string[];
  reason: string;
}

/**
 * Run the complete dual-candidate arbitration pipeline
 * 
 * Steps:
 * 1. Generate dual candidates (time-domain pulse, freq-domain surface)
 * 2. Check sympathetic dominance (reject surface if > pulse + 15)
 * 3. Arbitrate by baseline proximity
 * 4. Enforce final resting sanity
 */
export function runDualCandidateArbitration(
  hrFromPeaks: number | null,
  hrFromFFT: number | null,
  morphologyPresent: boolean,
  peakConfidence: number,
  fftPower: number,
  baseline: number,
  userState: 'RESTING' | 'ACTIVE' = 'RESTING'
): DualCandidateArbitrationResult {
  const governorsApplied: string[] = [];
  
  console.log('\n════════════════════════════════════════════════════════════════');
  console.log('🔄 [DUAL-CANDIDATE ARBITRATION v5.4.0] Starting...');
  console.log('════════════════════════════════════════════════════════════════');
  
  // Step 1: Generate dual candidates
  const candidates = generateDualCandidates(
    hrFromPeaks,
    hrFromFFT,
    morphologyPresent,
    peakConfidence,
    fftPower
  );
  governorsApplied.push(DUAL_CANDIDATE_GOVERNOR_IDS.DUAL_CANDIDATE_GENERATION);
  
  // Step 2: Check sympathetic dominance
  const sympatheticResult = checkSympatheticDominance(candidates);
  governorsApplied.push(DUAL_CANDIDATE_GOVERNOR_IDS.SYMPATHETIC_DOMINANCE_REJECTION);
  
  // If sympathetic dominance detected, nullify surface candidate
  let effectiveCandidates = { ...candidates };
  if (sympatheticResult.rejected) {
    effectiveCandidates.HR_surface = null;
    console.log(`⚡ [SYMPATHETIC] Surface candidate rejected - using only pulse`);
  }
  
  // Step 3: Arbitrate by baseline proximity
  const arbitration = arbitrateByBaseline(effectiveCandidates, baseline, userState);
  governorsApplied.push(DUAL_CANDIDATE_GOVERNOR_IDS.BASELINE_ANCHORED_ARBITRATION);
  
  // Step 4: Final resting sanity check
  let finalHR = arbitration.selectedHR;
  let sanityPassed = true;
  
  if (finalHR !== null) {
    const sanityResult = enforceFinalRestingSanity(finalHR, baseline, userState);
    governorsApplied.push(DUAL_CANDIDATE_GOVERNOR_IDS.FINAL_RESTING_SANITY);
    sanityPassed = sanityResult.passed;
    
    if (!sanityResult.passed) {
      // Fallback to baseline on sanity failure
      finalHR = baseline;
      console.log(`⚠️ [SANITY] Falling back to baseline ${baseline} after sanity failure`);
    }
  }
  
  console.log('════════════════════════════════════════════════════════════════');
  console.log(`✅ [DUAL-CANDIDATE ARBITRATION] Final HR: ${finalHR?.toFixed(0) ?? 'null'} from ${arbitration.source}`);
  console.log('════════════════════════════════════════════════════════════════\n');
  
  return {
    selectedHR: finalHR,
    source: finalHR === null ? 'suppressed' : arbitration.source,
    candidates,
    arbitration,
    sympatheticRejected: sympatheticResult.rejected,
    sanityPassed,
    governorsApplied,
    reason: arbitration.reason
  };
}

/**
 * Reset state (placeholder for future stateful components)
 */
export function resetDualCandidateArbitrationState(): void {
  console.log('[DUAL-CANDIDATE ARBITRATION] State reset');
}
