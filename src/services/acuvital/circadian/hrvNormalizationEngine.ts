/**
 * HRV Normalization Engine
 * 
 * Computes Normalized HRV (NHV) score from raw RMSSD values
 * using personal baseline (14–21 days) or age-adjusted population fallback.
 * 
 * AI Estimate – Not for Diagnostics
 */

import type { NHVResult, RMSSDBand, AgeAdjustedBaseline } from './types/cisTypes';

// ═══════════════════════════════════════════════════════════════════════════════
// RMSSD THRESHOLD BANDS
// ═══════════════════════════════════════════════════════════════════════════════

export function getRMSSDBand(rmssd: number): RMSSDBand {
  if (rmssd > 60) return 'Excellent';
  if (rmssd >= 40) return 'Good';
  if (rmssd >= 25) return 'Moderate';
  if (rmssd >= 15) return 'Low';
  return 'Very Low';
}

// ═══════════════════════════════════════════════════════════════════════════════
// AGE-ADJUSTED POPULATION FALLBACK
// ═══════════════════════════════════════════════════════════════════════════════

const AGE_BASELINES: AgeAdjustedBaseline[] = [
  { ageRange: '20-30', expectedRMSSD: 57 },
  { ageRange: '30-40', expectedRMSSD: 47 },
  { ageRange: '40-50', expectedRMSSD: 37 },
  { ageRange: '50-60', expectedRMSSD: 32 },
  { ageRange: '60+',   expectedRMSSD: 27 },
];

export function getAgeAdjustedBaseline(age?: number): number {
  if (!age || age < 20) return 57; // default to youngest
  if (age <= 30) return 57;
  if (age <= 40) return 47;
  if (age <= 50) return 37;
  if (age <= 60) return 32;
  return 27;
}

// ═══════════════════════════════════════════════════════════════════════════════
// PERSONAL BASELINE
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Compute personal baseline as median of recent RMSSD values (14–21 days resting)
 */
export function computePersonalBaseline(recentRMSSD: number[]): number | null {
  if (!recentRMSSD || recentRMSSD.length < 5) return null; // need minimum data
  
  const sorted = [...recentRMSSD].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

// ═══════════════════════════════════════════════════════════════════════════════
// NHV RATIO → SCORE MAPPING
// ═══════════════════════════════════════════════════════════════════════════════

function nhvRatioToScore(ratio: number): number {
  if (ratio >= 1.1) return Math.min(100, 90 + (ratio - 1.1) * 100);
  if (ratio >= 0.9) return 70 + ((ratio - 0.9) / 0.2) * 20;
  if (ratio >= 0.75) return 50 + ((ratio - 0.75) / 0.15) * 20;
  if (ratio >= 0.6) return 30 + ((ratio - 0.6) / 0.15) * 20;
  return Math.max(0, ratio / 0.6 * 30);
}

function getRecoveryStatus(score: number): NHVResult['recoveryStatus'] {
  if (score >= 90) return 'Above Baseline';
  if (score >= 70) return 'Normal';
  if (score >= 50) return 'Mild Suppression';
  if (score >= 30) return 'Significant Stress';
  return 'Severe Suppression';
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN: Compute NHV
// ═══════════════════════════════════════════════════════════════════════════════

export function computeNHV(
  currentRMSSD: number,
  recentHistory?: number[],
  age?: number
): NHVResult {
  // Step 1: Determine baseline
  const personalBaseline = recentHistory ? computePersonalBaseline(recentHistory) : null;
  const baselineRMSSD = personalBaseline ?? getAgeAdjustedBaseline(age);
  const baselineSource: NHVResult['baselineSource'] = personalBaseline ? 'personal' : 'population';

  // Step 2: Compute ratio
  const nhvRatio = baselineRMSSD > 0 ? currentRMSSD / baselineRMSSD : 0;

  // Step 3: Map to score
  const score = Math.round(nhvRatioToScore(nhvRatio));

  // Step 4: RMSSD band
  const rmsSDBand = getRMSSDBand(currentRMSSD);

  return {
    score,
    rmsSDBand,
    rawRMSSD: currentRMSSD,
    baselineRMSSD,
    baselineSource,
    nhvRatio: Math.round(nhvRatio * 100) / 100,
    recoveryStatus: getRecoveryStatus(score),
  };
}

export { AGE_BASELINES };
