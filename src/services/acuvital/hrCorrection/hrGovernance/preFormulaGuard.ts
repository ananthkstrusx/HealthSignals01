/**
 * Pre-Formula Guard
 * id: spectrasense.hr.pre_formula_guard
 * 
 * Guarantees proprietary formulae never see a broken HR.
 * This is the final gate before any HR value reaches downstream processing.
 */

import { selectBestHRCandidate } from './peakSelectionPolicy';
import { computeSTFTPersistence, getPersistentCandidates } from './timeFrequencyPersistence';
import { resetTemporalCoherenceState, getLastValidHR } from './temporalCoherence';
import { resetRRHarmonicState } from './rrHarmonicRejection';
import type { PreFormulaGuardResult, HRGovernanceConfig, HRGovernanceResult } from './types';

/**
 * Apply all HR governance checks and determine if formula execution should proceed
 */
export function applyPreFormulaGuard(
  rppgSignal: number[],
  fps: number,
  context: {
    baselineHR: number | null;
    rrFrequencyHz: number | null;
    roiHRValues?: Record<string, number>;
    isResting?: boolean;
  },
  config?: Partial<HRGovernanceConfig>
): PreFormulaGuardResult {
  // Step 1: Compute time-frequency persistence (STFT)
  const persistentCandidates = getPersistentCandidates(rppgSignal, fps, 0.4);
  
  // If no persistent candidates, try single-window FFT as fallback
  let candidates: { frequencyHz: number; power: number; persistenceScore: number }[];
  
  if (persistentCandidates.length === 0) {
    // Fallback: compute persistence with lower threshold
    const persistence = computeSTFTPersistence(rppgSignal, fps, 4, 50, 0.3);
    
    if (persistence.persistentFrequencyHz && persistence.persistentFrequencyHz > 0) {
      candidates = [{
        frequencyHz: persistence.persistentFrequencyHz,
        power: 1.0,
        persistenceScore: persistence.persistenceScore
      }];
    } else {
      // No valid candidates at all
      const lastValid = getLastValidHR();
      console.log(`🛑 PRE-FORMULA GUARD: No persistent frequency found, using last valid: ${lastValid?.toFixed(0) ?? 'none'} bpm`);
      
      return {
        canProceed: lastValid !== null,
        governedHR: lastValid,
        governanceResult: {
          selectedHR: lastValid,
          suppressed: true,
          suppressionReason: 'no_persistent_frequency',
          candidatesEvaluated: [],
          rrFrequencyHz: context.rrFrequencyHz,
          baselineHR: context.baselineHR,
          lastValidHR: lastValid,
          governanceApplied: ['time_frequency_persistence'],
          qaTwinValidation: {
            passed: false,
            violations: ['no_persistent_frequency_found'],
            autoCorrections: lastValid ? [`retained_last_valid_${lastValid.toFixed(0)}bpm`] : []
          }
        },
        reason: 'no_persistent_frequency'
      };
    }
  } else {
    candidates = persistentCandidates.map(c => ({
      frequencyHz: c.frequencyHz,
      power: c.avgPower,
      persistenceScore: c.persistenceScore
    }));
  }
  
  // Step 2: Apply peak selection policy with all governance
  const governanceResult = selectBestHRCandidate(candidates, context, config);
  
  // Step 3: Pre-formula guard decision
  if (governanceResult.suppressed || governanceResult.selectedHR === null) {
    console.log(`🛑 PRE-FORMULA GUARD: Formula execution BLOCKED - ${governanceResult.suppressionReason}`);
    return {
      canProceed: false,
      governedHR: governanceResult.lastValidHR,
      governanceResult,
      reason: `hr_blocked_pre_formula_${governanceResult.suppressionReason}`
    };
  }
  
  console.log(`✅ PRE-FORMULA GUARD: HR ${governanceResult.selectedHR} bpm approved for formula execution`);
  return {
    canProceed: true,
    governedHR: governanceResult.selectedHR,
    governanceResult,
    reason: 'hr_approved_for_formula'
  };
}

/**
 * Validate an HR value without running full governance
 * Useful for quick validation checks
 */
export function quickValidateHR(
  hrBpm: number,
  context: {
    baselineHR: number | null;
    rrFrequencyHz: number | null;
  }
): { valid: boolean; reason: string } {
  // Check baseline band
  if (context.baselineHR) {
    const tolerance = context.baselineHR * 0.15;
    if (hrBpm < context.baselineHR - tolerance || hrBpm > context.baselineHR + tolerance) {
      return { valid: false, reason: 'outside_baseline_band' };
    }
  }
  
  // Check RR harmonic
  if (context.rrFrequencyHz) {
    const hrHz = hrBpm / 60;
    const rr2x = context.rrFrequencyHz * 2;
    const rr3x = context.rrFrequencyHz * 3;
    
    if (Math.abs(hrHz - rr2x) < 0.05 || Math.abs(hrHz - rr3x) < 0.05) {
      return { valid: false, reason: 'rr_harmonic' };
    }
  }
  
  // Check physiological range
  if (hrBpm < 40 || hrBpm > 200) {
    return { valid: false, reason: 'outside_physiological_range' };
  }
  
  return { valid: true, reason: 'valid' };
}

/**
 * Reset all HR governance state
 */
export function resetHRGovernanceState(): void {
  resetTemporalCoherenceState();
  resetRRHarmonicState();
}

export { getLastValidHR };
