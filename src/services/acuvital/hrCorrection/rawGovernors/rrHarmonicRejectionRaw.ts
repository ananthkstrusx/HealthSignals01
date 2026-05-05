/**
 * Rule 3: Raw-Level RR Harmonic Rejection (MOST IMPORTANT)
 * id: spectrasense.raw.hr.rr_harmonic_rejection
 * 
 * Problem fixed: HR ≈ 2×RR or 3×RR
 * Action: Reject harmonics at the raw frequency-candidate level
 * 
 * ⚠️ This must run before peak ranking.
 */

// Re-export FrequencyCandidate for external use
export type { FrequencyCandidate, GovernorRejection } from './types';
import type { FrequencyCandidate, GovernorRejection } from './types';
import { RAW_GOVERNOR_IDS, RAW_LOG_REASONS } from './types';

// Tolerance for harmonic detection - slightly wider at raw level
const DEFAULT_TOLERANCE_HZ = 0.08;

/**
 * Reject frequency candidates that are harmonics of the respiration rate
 * This is the MOST IMPORTANT governor for fixing HR overestimation
 */
export function rejectRRHarmonicsRaw(
  frequencyCandidates: FrequencyCandidate[],
  rrFrequencyHz: number | null,
  toleranceHz: number = DEFAULT_TOLERANCE_HZ
): { filtered: FrequencyCandidate[]; rejections: GovernorRejection[] } {
  if (!rrFrequencyHz || rrFrequencyHz <= 0) {
    console.log(`⚠️ [${RAW_GOVERNOR_IDS.RR_HARMONIC_REJECTION}] No valid RR frequency - skipping harmonic rejection`);
    return { filtered: frequencyCandidates, rejections: [] };
  }

  const rejections: GovernorRejection[] = [];
  const filtered: FrequencyCandidate[] = [];

  // Calculate harmonic frequencies to reject
  const harmonics = {
    second: rrFrequencyHz * 2,  // 2×RR - most common problem
    third: rrFrequencyHz * 3,   // 3×RR - also problematic
    fourth: rrFrequencyHz * 4   // 4×RR - less common but possible
  };

  console.log(`🔍 [${RAW_GOVERNOR_IDS.RR_HARMONIC_REJECTION}] Checking for RR harmonics:`, {
    rrFrequencyHz: rrFrequencyHz.toFixed(3),
    rrBpm: (rrFrequencyHz * 60).toFixed(1),
    harmonicsHz: {
      '2×RR': harmonics.second.toFixed(3),
      '3×RR': harmonics.third.toFixed(3),
      '4×RR': harmonics.fourth.toFixed(3)
    },
    harmonicsBpm: {
      '2×RR': (harmonics.second * 60).toFixed(1),
      '3×RR': (harmonics.third * 60).toFixed(1),
      '4×RR': (harmonics.fourth * 60).toFixed(1)
    },
    toleranceHz,
    candidatesCount: frequencyCandidates.length
  });

  for (const candidate of frequencyCandidates) {
    const f = candidate.frequencyHz;
    
    // Check against each harmonic
    const is2xRR = Math.abs(f - harmonics.second) < toleranceHz;
    const is3xRR = Math.abs(f - harmonics.third) < toleranceHz;
    const is4xRR = Math.abs(f - harmonics.fourth) < toleranceHz;
    
    if (is2xRR || is3xRR || is4xRR) {
      const harmonicType = is2xRR ? '2×RR' : is3xRR ? '3×RR' : '4×RR';
      const harmonicFreq = is2xRR ? harmonics.second : is3xRR ? harmonics.third : harmonics.fourth;
      
      rejections.push({
        governorId: RAW_GOVERNOR_IDS.RR_HARMONIC_REJECTION,
        candidateHz: f,
        reason: `Candidate ${f.toFixed(3)} Hz (${(f * 60).toFixed(1)} bpm) is ${harmonicType} harmonic of RR (${rrFrequencyHz.toFixed(3)} Hz)`,
        logReason: RAW_LOG_REASONS.RR_HARMONIC_REJECTED
      });
      
      // Mark as rejected but keep in list for reference
      filtered.push({
        ...candidate,
        rejected: true,
        rejectionReason: `${harmonicType} harmonic (RR=${rrFrequencyHz.toFixed(2)} Hz, harmonic=${harmonicFreq.toFixed(2)} Hz)`
      });
      
      console.log(`❌ [${RAW_GOVERNOR_IDS.RR_HARMONIC_REJECTION}] ${RAW_LOG_REASONS.RR_HARMONIC_REJECTED}:`, {
        candidateHz: f.toFixed(3),
        candidateBpm: (f * 60).toFixed(1),
        harmonicType,
        rrHz: rrFrequencyHz.toFixed(3),
        deviationHz: Math.abs(f - harmonicFreq).toFixed(4)
      });
    } else {
      // Not a harmonic - keep candidate
      filtered.push(candidate);
    }
  }

  const rejectedCount = rejections.length;
  const passedCount = filtered.filter(c => !c.rejected).length;
  
  console.log(`✅ [${RAW_GOVERNOR_IDS.RR_HARMONIC_REJECTION}] Summary:`, {
    totalCandidates: frequencyCandidates.length,
    rejected: rejectedCount,
    passed: passedCount,
    rejectedBpms: rejections.map(r => (r.candidateHz * 60).toFixed(1))
  });

  return { filtered, rejections };
}

/**
 * Check if a single frequency is an RR harmonic
 */
export function isRRHarmonic(
  frequencyHz: number,
  rrFrequencyHz: number,
  toleranceHz: number = DEFAULT_TOLERANCE_HZ
): { isHarmonic: boolean; harmonicType: string | null } {
  if (!rrFrequencyHz || rrFrequencyHz <= 0) {
    return { isHarmonic: false, harmonicType: null };
  }

  const is2xRR = Math.abs(frequencyHz - rrFrequencyHz * 2) < toleranceHz;
  const is3xRR = Math.abs(frequencyHz - rrFrequencyHz * 3) < toleranceHz;
  const is4xRR = Math.abs(frequencyHz - rrFrequencyHz * 4) < toleranceHz;

  if (is2xRR) return { isHarmonic: true, harmonicType: '2×RR' };
  if (is3xRR) return { isHarmonic: true, harmonicType: '3×RR' };
  if (is4xRR) return { isHarmonic: true, harmonicType: '4×RR' };

  return { isHarmonic: false, harmonicType: null };
}

/**
 * Get expected problematic frequencies based on RR
 */
export function getProblematicHarmonicFrequencies(rrFrequencyHz: number): number[] {
  if (!rrFrequencyHz || rrFrequencyHz <= 0) return [];
  
  return [
    rrFrequencyHz * 2,  // 2×RR
    rrFrequencyHz * 3,  // 3×RR
    rrFrequencyHz * 4   // 4×RR
  ];
}
