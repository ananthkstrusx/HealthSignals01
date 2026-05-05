/**
 * Circadian Integrity Score (CIS) Engine
 * 
 * CIS = 0.4 * Amplitude + 0.35 * Stability + 0.25 * Phase
 * 
 * Cross-system modifiers:
 * - Fatigue (Hb Intelligence) → dampens Amplitude
 * - PhysioTrace reserve/adaptation → penalizes Stability
 * - AcuRhythm variability → modifies Stability
 * 
 * AI Estimate – Not for Diagnostics
 */

import type {
  CISInput,
  CISResult,
  CISComponents,
  CISAmplitude,
  CISStability,
  CISPhase,
  CISStatusLabel,
  CrossSystemInput,
  CrossSystemModifiers,
} from './types/cisTypes';

// ═══════════════════════════════════════════════════════════════════════════════
// WEIGHTS
// ═══════════════════════════════════════════════════════════════════════════════

const CIS_WEIGHTS = { amplitude: 0.4, stability: 0.35, phase: 0.25 } as const;

// ═══════════════════════════════════════════════════════════════════════════════
// HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

function mean(arr: number[]): number {
  if (!arr.length) return 0;
  return arr.reduce((s, v) => s + v, 0) / arr.length;
}

function stdDev(arr: number[]): number {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return Math.sqrt(arr.reduce((s, v) => s + (v - m) ** 2, 0) / (arr.length - 1));
}

function clamp(val: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, val));
}

function statusFromScore(score: number): CISStatusLabel {
  if (score >= 80) return 'Excellent';
  if (score >= 60) return 'Good';
  if (score >= 40) return 'Moderate';
  return 'Poor';
}

// ═══════════════════════════════════════════════════════════════════════════════
// AMPLITUDE: Day vs Night contrast
// ═══════════════════════════════════════════════════════════════════════════════

function computeAmplitude(input: CISInput, cs?: CrossSystemInput): CISAmplitude {
  const dayHRMean = mean(input.dayHRValues);
  const nightHRMean = mean(input.nightHRValues);
  const dayHRVMean = mean(input.dayHRVValues);
  const nightHRVMean = mean(input.nightHRVValues);

  // HR should drop at night; HRV should rise at night
  const hrContrast = dayHRMean > 0 ? (dayHRMean - nightHRMean) / dayHRMean : 0;
  const hrvContrast = nightHRVMean > 0 && dayHRVMean > 0
    ? (nightHRVMean - dayHRVMean) / dayHRVMean
    : 0;

  // Normalize: typical healthy dip is ~10-20% for HR, ~20-40% for HRV
  const hrScore = clamp((hrContrast / 0.15) * 50, 0, 50);
  const hrvScore = clamp((hrvContrast / 0.3) * 50, 0, 50);
  let rawScore = clamp(hrScore + hrvScore);

  // Fatigue dampening
  let fatiguePenalty = 0;
  if (cs?.fatigueClassification === 'High') {
    fatiguePenalty = rawScore * 0.12; // 12% penalty
  } else if (cs?.fatigueClassification === 'Moderate') {
    fatiguePenalty = rawScore * 0.06; // 6% penalty
  }

  const adjustedScore = clamp(Math.round(rawScore - fatiguePenalty));

  return {
    score: adjustedScore,
    status: statusFromScore(adjustedScore),
    fatiguePenalty: Math.round(fatiguePenalty * 10) / 10,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// STABILITY: Day-to-day consistency
// ═══════════════════════════════════════════════════════════════════════════════

function computeStability(input: CISInput, cs?: CrossSystemInput): CISStability {
  const hrvSD = stdDev(input.hrvHistory);
  const hrSD = stdDev(input.hrHistory);

  // Normalize variance: lower is better
  // Typical healthy HRV SD ~10-15ms, HR SD ~5-8bpm
  const hrvVariance = clamp(hrvSD / 25, 0, 1); // 25ms = high variance
  const hrVariance = clamp(hrSD / 15, 0, 1);   // 15bpm = high variance

  let rawScore = clamp(Math.round(100 - (hrvVariance * 50 + hrVariance * 50)));

  // PhysioTrace reserve penalty
  let reservePenalty = 0;
  if (cs?.reserveState === 'depleting') {
    reservePenalty = rawScore * 0.10;
  } else if (cs?.reserveState === 'strained') {
    reservePenalty = rawScore * 0.05;
  }

  if (cs?.adaptationEffort === 'high') {
    reservePenalty += rawScore * 0.05;
  }

  // AcuRhythm rhythm modifier
  let rhythmModifier = 0;
  if (cs?.rhythmVariability !== undefined) {
    if (cs.rhythmVariability < 0.3) {
      rhythmModifier = -3; // slight boost (subtract penalty)
    } else if (cs.rhythmVariability > 0.7) {
      rhythmModifier = rawScore * 0.05; // 5% penalty
    }
  }

  const adjustedScore = clamp(Math.round(rawScore - reservePenalty - rhythmModifier));

  return {
    score: adjustedScore,
    status: statusFromScore(adjustedScore),
    reservePenalty: Math.round(reservePenalty * 10) / 10,
    rhythmModifier: Math.round(rhythmModifier * 10) / 10,
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// PHASE ALIGNMENT: Timing correctness
// ═══════════════════════════════════════════════════════════════════════════════

function computePhase(input: CISInput): CISPhase {
  // If peak timing data is available, compare against expected circadian window
  // Expected: Peak HR around 14:00-18:00 (hour 14-18), Peak HRV around 02:00-05:00 (hour 2-5)
  
  if (!input.peakHRTimestamps?.length && !input.peakHRVTimestamps?.length) {
    // Fallback: use HR day/night ratio as crude phase indicator
    const dayMean = mean(input.dayHRValues);
    const nightMean = mean(input.nightHRValues);
    const ratio = dayMean > 0 ? nightMean / dayMean : 1;
    // Well-aligned: night HR is 85-95% of day HR
    const deviation = Math.abs(ratio - 0.9);
    const score = clamp(Math.round(100 - deviation * 500));
    return { score, status: statusFromScore(score) };
  }

  // Use peak timing if available
  let totalDeviation = 0;
  let count = 0;

  if (input.peakHRTimestamps?.length) {
    for (const ts of input.peakHRTimestamps) {
      const hour = new Date(ts).getHours();
      // Expected peak HR: 14-18h
      const idealCenter = 16;
      const dev = Math.abs(hour - idealCenter);
      totalDeviation += Math.min(dev, 24 - dev); // handle wrap-around
      count++;
    }
  }

  if (input.peakHRVTimestamps?.length) {
    for (const ts of input.peakHRVTimestamps) {
      const hour = new Date(ts).getHours();
      // Expected peak HRV: 2-5h
      const idealCenter = 3.5;
      const dev = Math.abs(hour - idealCenter);
      totalDeviation += Math.min(dev, 24 - dev);
      count++;
    }
  }

  const avgDeviation = count > 0 ? totalDeviation / count : 6;
  // Score: 0 deviation = 100, 6h deviation = 0
  const score = clamp(Math.round(100 - (avgDeviation / 6) * 100));
  return { score, status: statusFromScore(score) };
}

// ═══════════════════════════════════════════════════════════════════════════════
// CROSS-SYSTEM MODIFIERS SUMMARY
// ═══════════════════════════════════════════════════════════════════════════════

function buildModifiersSummary(cs?: CrossSystemInput): CrossSystemModifiers {
  let fatigueImpact: CrossSystemModifiers['fatigueImpact'] = 'None';
  if (cs?.fatigueClassification === 'High') fatigueImpact = 'Significant';
  else if (cs?.fatigueClassification === 'Moderate') fatigueImpact = 'Mild';

  let rhythmQuality: CrossSystemModifiers['rhythmQuality'] = 'Stable';
  if (cs?.rhythmState === 'AFIB_LIKELY' || (cs?.rhythmVariability !== undefined && cs.rhythmVariability > 0.7)) {
    rhythmQuality = 'Unstable';
  } else if (cs?.rhythmState === 'IRREGULAR' || (cs?.rhythmVariability !== undefined && cs.rhythmVariability > 0.4)) {
    rhythmQuality = 'Variable';
  }

  let reserveStatus: CrossSystemModifiers['reserveStatus'] = 'Adequate';
  if (cs?.reserveState === 'depleting') reserveStatus = 'Depleting';
  else if (cs?.reserveState === 'strained') reserveStatus = 'Strained';

  return { fatigueImpact, rhythmQuality, reserveStatus };
}

// ═══════════════════════════════════════════════════════════════════════════════
// MAIN: Compute CIS
// ═══════════════════════════════════════════════════════════════════════════════

export function computeCIS(input: CISInput): CISResult {
  const amplitude = computeAmplitude(input, input.crossSystem);
  const stability = computeStability(input, input.crossSystem);
  const phase = computePhase(input);

  const finalScore = clamp(Math.round(
    CIS_WEIGHTS.amplitude * amplitude.score +
    CIS_WEIGHTS.stability * stability.score +
    CIS_WEIGHTS.phase * phase.score
  ));

  return {
    score: finalScore,
    status: statusFromScore(finalScore),
    components: { amplitude, stability, phase },
    weights: { ...CIS_WEIGHTS },
    crossSystemModifiers: buildModifiersSummary(input.crossSystem),
  };
}
