/**
 * Physiological Phase Classifier
 *
 * Deterministic, non-diagnostic classification of the individual's current
 * physiological state. Used ONLY to contextualize validation explanations.
 *
 * Allowed phases:
 *   - Stable    — HR + BP within 1 SD, trend unchanged over 5+ readings
 *   - Adapting  — Consistent directional drift across 3+ readings
 *   - Recovering — Prior deviation narrowing toward baseline
 *   - Drifting  — Variance increasing or trend oscillating
 *
 * EXPLICIT NON-GOALS:
 *   - No genetic data or omics-based stratification
 *   - No treatment recommendations
 *   - No outcome prediction models
 *   - No population risk scoring
 *   - No diagnostic language
 *
 * This module practices precision medicine by personalizing how physiology
 * is interpreted, validated, and trusted over time.
 */

import type { TrendHistory, PatientProfile, AcuVitalEstimates } from './types';

export type PhysiologicalPhase = 'Stable' | 'Adapting' | 'Recovering' | 'Drifting';

export interface PhaseClassification {
  phase: PhysiologicalPhase;
  explanation: string;
}

function mean(arr: number[]): number {
  if (!arr.length) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stdDev(arr: number[]): number {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return Math.sqrt(arr.reduce((a, b) => a + (b - m) ** 2, 0) / (arr.length - 1));
}

/**
 * Checks if the last `n` values form a monotonic trend (all increasing or all decreasing).
 */
function isMonotonic(arr: number[], n: number): 'up' | 'down' | null {
  if (arr.length < n) return null;
  const tail = arr.slice(-n);
  let allUp = true;
  let allDown = true;
  for (let i = 1; i < tail.length; i++) {
    if (tail[i] <= tail[i - 1]) allUp = false;
    if (tail[i] >= tail[i - 1]) allDown = false;
  }
  if (allUp) return 'up';
  if (allDown) return 'down';
  return null;
}

/**
 * Checks if values are narrowing toward a baseline (recovering).
 */
function isNarrowing(arr: number[], baseline: number): boolean {
  if (arr.length < 3) return false;
  const tail = arr.slice(-3);
  const deltas = tail.map((v) => Math.abs(v - baseline));
  return deltas[2] < deltas[0] && deltas[1] <= deltas[0];
}

/**
 * Classify the current physiological phase from trend data.
 */
export function classifyPhysiologicalPhase(
  trendHistory: TrendHistory,
  profile: PatientProfile,
  _estimates: AcuVitalEstimates
): PhaseClassification {
  const hrHist = trendHistory.hrHistory ?? [];
  const sysHist = trendHistory.systolicHistory ?? [];

  // Insufficient data → default to Stable (no evidence of instability)
  if (hrHist.length < 3 && sysHist.length < 3) {
    return {
      phase: 'Stable',
      explanation: 'Insufficient trend data for phase classification; defaulting to Stable.',
    };
  }

  // Check for Adapting — monotonic drift across 3+ readings
  const hrMono = isMonotonic(hrHist, 3);
  const sysMono = isMonotonic(sysHist, 3);

  if (hrMono || sysMono) {
    const direction = hrMono ?? sysMono;
    return {
      phase: 'Adapting',
      explanation: `Physiological trend shows consistent ${direction === 'up' ? 'upward' : 'downward'} movement across recent readings.`,
    };
  }

  // Check for Recovering — deviation narrowing toward baseline
  const hrBaseline = profile.baselineHR;
  const sysBaseline = profile.baselineSystolic;

  if (hrBaseline !== undefined && isNarrowing(hrHist, hrBaseline)) {
    return {
      phase: 'Recovering',
      explanation: 'Heart rate deviation is narrowing toward personal baseline.',
    };
  }
  if (sysBaseline !== undefined && isNarrowing(sysHist, sysBaseline)) {
    return {
      phase: 'Recovering',
      explanation: 'Blood pressure deviation is narrowing toward personal baseline.',
    };
  }

  // Check for Drifting — variance increasing
  const primaryHist = hrHist.length >= sysHist.length ? hrHist : sysHist;
  if (primaryHist.length >= 5) {
    const firstHalf = primaryHist.slice(0, Math.floor(primaryHist.length / 2));
    const secondHalf = primaryHist.slice(Math.floor(primaryHist.length / 2));
    const sdFirst = stdDev(firstHalf);
    const sdSecond = stdDev(secondHalf);
    if (sdSecond > sdFirst * 1.5 && sdSecond > 1) {
      return {
        phase: 'Drifting',
        explanation: 'Physiological variance is increasing across recent readings; trend direction is unclear.',
      };
    }
  }

  // Check for Stable — within 1 SD of baseline, 5+ readings
  const hrSD = profile.stdDevHR;
  if (
    hrHist.length >= 5 &&
    hrBaseline !== undefined &&
    hrSD !== undefined &&
    hrSD > 0
  ) {
    const recentHR = hrHist.slice(-5);
    const allWithinSD = recentHR.every((v) => Math.abs(v - hrBaseline) <= hrSD);
    if (allWithinSD) {
      return {
        phase: 'Stable',
        explanation: 'All recent readings are within one standard deviation of personal baseline.',
      };
    }
  }

  // Default: Stable
  return {
    phase: 'Stable',
    explanation: 'Physiological trends do not indicate adaptation, recovery, or drift.',
  };
}
