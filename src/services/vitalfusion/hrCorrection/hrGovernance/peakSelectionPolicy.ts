/**
 * HR Peak Selection Policy
 * id: spectrasense.hr.peak_selection_policy
 * 
 * Replaces "strongest peak wins" logic with physiologically valid selection.
 * In rPPG, HR must be selected by persistence and physiology — never by peak height.
 * 
 * Selection order:
 * 1. Persistent frequency across windows
 * 2. Within baseline band
 * 3. Not RR harmonic
 * 4. ROI consistent
 * 5. Temporally coherent
 * FALLBACK: Suppress value, retain last valid
 */

import { checkBaselineBandLock } from './baselineBandLock';
import { checkRRHarmonicRejection } from './rrHarmonicRejection';
import { checkTemporalCoherence, getLastValidHR, updateLastValidHR } from './temporalCoherence';
import { checkMultiRoiHRAgreement } from './multiRoiAgreement';
import type { HRCandidate, HRGovernanceResult, HRGovernanceConfig, DEFAULT_HR_GOVERNANCE_CONFIG } from './types';

/**
 * Select the best HR candidate using physiologically valid selection policy
 */
export function selectBestHRCandidate(
  candidates: { frequencyHz: number; power: number; persistenceScore?: number }[],
  context: {
    baselineHR: number | null;
    rrFrequencyHz: number | null;
    roiHRValues?: Record<string, number>;
    isResting?: boolean;
  },
  config: Partial<HRGovernanceConfig> = {}
): HRGovernanceResult {
  const effectiveConfig: HRGovernanceConfig = {
    baselineBandLock: { enabled: true, tolerancePercent: 15, ...config.baselineBandLock },
    rrHarmonicRejection: { enabled: true, toleranceHz: 0.05, ...config.rrHarmonicRejection },
    timeFrequencyEnforcement: { enabled: true, minPersistenceWindows: 3, ...config.timeFrequencyEnforcement },
    multiRoiAgreement: { enabled: true, maxDeviationBpm: 10, ...config.multiRoiAgreement },
    temporalCoherence: { enabled: true, maxJumpBpmAtRest: 10, maxJumpBpmActive: 25, ...config.temporalCoherence }
  };
  
  const governanceApplied: string[] = [];
  const evaluatedCandidates: HRCandidate[] = [];
  const violations: string[] = [];
  const autoCorrections: string[] = [];
  
  // Check multi-ROI agreement first (affects all candidates)
  let roiAgreement = { agree: true, reason: 'not_checked' };
  if (context.roiHRValues && effectiveConfig.multiRoiAgreement.enabled) {
    roiAgreement = checkMultiRoiHRAgreement(
      context.roiHRValues, 
      effectiveConfig.multiRoiAgreement.maxDeviationBpm
    );
    governanceApplied.push('multi_roi_agreement');
    if (!roiAgreement.agree) {
      violations.push(roiAgreement.reason);
    }
  }
  
  for (const candidate of candidates) {
    const hrBpm = candidate.frequencyHz * 60;
    
    // Check 1: Baseline band lock
    let bandLockResult = { inBand: true, reason: 'disabled' };
    if (effectiveConfig.baselineBandLock.enabled) {
      bandLockResult = checkBaselineBandLock(
        hrBpm, 
        context.baselineHR, 
        effectiveConfig.baselineBandLock.tolerancePercent
      );
      if (!governanceApplied.includes('baseline_band_lock')) {
        governanceApplied.push('baseline_band_lock');
      }
    }
    
    // Check 2: RR harmonic rejection (CRITICAL)
    let rrHarmonicResult = { isRrHarmonic: false, reason: 'disabled' };
    if (effectiveConfig.rrHarmonicRejection.enabled) {
      rrHarmonicResult = checkRRHarmonicRejection(
        candidate.frequencyHz, 
        context.rrFrequencyHz, 
        effectiveConfig.rrHarmonicRejection.toleranceHz
      );
      if (!governanceApplied.includes('rr_harmonic_rejection')) {
        governanceApplied.push('rr_harmonic_rejection');
      }
    }
    
    // Check 3: Temporal coherence
    let temporalResult = { isCoherent: true, reason: 'disabled' };
    if (effectiveConfig.temporalCoherence.enabled) {
      temporalResult = checkTemporalCoherence(
        hrBpm, 
        context.isResting ?? true, 
        effectiveConfig.temporalCoherence.maxJumpBpmAtRest,
        effectiveConfig.temporalCoherence.maxJumpBpmActive
      );
      if (!governanceApplied.includes('temporal_coherence')) {
        governanceApplied.push('temporal_coherence');
      }
    }
    
    // Compute composite score based on selection order from spec
    let compositeScore = 0;
    
    // Priority 1: Persistence (0.30 weight)
    const persistence = candidate.persistenceScore ?? 0.5;
    compositeScore += persistence * 0.30;
    
    // Priority 2: Within baseline band (0.25 weight)
    compositeScore += bandLockResult.inBand ? 0.25 : 0;
    
    // Priority 3: Not RR harmonic (0.25 weight) - HARD REJECT if harmonic
    if (rrHarmonicResult.isRrHarmonic) {
      compositeScore = -1; // Negative score = hard reject
    } else {
      compositeScore += 0.25;
    }
    
    // Priority 4: ROI consistent (0.10 weight)
    compositeScore += roiAgreement.agree ? 0.10 : 0;
    
    // Priority 5: Temporally coherent (0.10 weight)
    compositeScore += temporalResult.isCoherent ? 0.10 : 0;
    
    evaluatedCandidates.push({
      frequencyHz: candidate.frequencyHz,
      hrBpm,
      power: candidate.power,
      persistenceScore: persistence,
      isRrHarmonic: rrHarmonicResult.isRrHarmonic,
      withinBaselineBand: bandLockResult.inBand,
      roiConsistent: roiAgreement.agree,
      temporallyCoherent: temporalResult.isCoherent,
      compositeScore
    });
  }
  
  // Sort by composite score (descending)
  evaluatedCandidates.sort((a, b) => b.compositeScore - a.compositeScore);
  
  // Select best candidate with positive score
  const bestCandidate = evaluatedCandidates.find(c => c.compositeScore > 0);
  
  if (!bestCandidate) {
    // FALLBACK: Suppress value, retain last valid
    const lastValid = getLastValidHR();
    console.log(`🚫 HR SUPPRESSED: No valid candidate found, retaining last valid: ${lastValid?.toFixed(0) ?? 'none'} bpm`);
    
    if (lastValid !== null) {
      autoCorrections.push(`retained_last_valid_hr_${lastValid.toFixed(0)}bpm`);
    }
    
    return {
      selectedHR: lastValid,
      suppressed: true,
      suppressionReason: 'hr_no_valid_peak',
      candidatesEvaluated: evaluatedCandidates,
      rrFrequencyHz: context.rrFrequencyHz,
      baselineHR: context.baselineHR,
      lastValidHR: lastValid,
      governanceApplied,
      qaTwinValidation: {
        passed: false,
        violations: ['no_valid_hr_candidate'],
        autoCorrections
      }
    };
  }
  
  // Update last valid HR
  updateLastValidHR(bestCandidate.hrBpm);
  
  const selectedHR = Math.round(bestCandidate.hrBpm * 10) / 10;
  console.log(`✅ HR SELECTED: ${selectedHR} bpm (persistence: ${(bestCandidate.persistenceScore * 100).toFixed(0)}%, score: ${bestCandidate.compositeScore.toFixed(2)})`);
  
  return {
    selectedHR,
    suppressed: false,
    suppressionReason: null,
    candidatesEvaluated: evaluatedCandidates,
    rrFrequencyHz: context.rrFrequencyHz,
    baselineHR: context.baselineHR,
    lastValidHR: bestCandidate.hrBpm,
    governanceApplied,
    qaTwinValidation: {
      passed: violations.length === 0,
      violations,
      autoCorrections
    }
  };
}
