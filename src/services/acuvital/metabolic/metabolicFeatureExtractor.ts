/**
 * AcuVital One — Metabolic Feature Extraction
 * 
 * Shared extraction for Glucose, HbA1c, Cholesterol from EstimationInput.
 * Coefficients from coefficientLoaderService (Zero Hard-Coding mandate).
 * 
 * AI Estimate – Not for Diagnostics
 */

import type { EstimationInput } from '@/services/acuvital/estimationEngines';
import { coefficientLoaderService } from '@/services/acuvital/CoefficientLoaderService';
import type { MetabolicFeatureVector } from './metabolicTypes';

// ============================================================================
// HELPERS
// ============================================================================

function mean(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function variance(arr: number[]): number {
  if (arr.length < 2) return 0;
  const m = mean(arr);
  return arr.reduce((sum, v) => sum + (v - m) ** 2, 0) / arr.length;
}

function stdDev(arr: number[]): number {
  return Math.sqrt(variance(arr));
}

function findPeaks(signal: number[]): number[] {
  const peaks: number[] = [];
  for (let i = 1; i < signal.length - 1; i++) {
    if (signal[i] > signal[i - 1] && signal[i] > signal[i + 1]) {
      peaks.push(i);
    }
  }
  return peaks;
}

// ============================================================================
// EXTRACTION
// ============================================================================

export function extractMetabolicFeatures(input: EstimationInput): MetabolicFeatureVector {
  const coeffs = coefficientLoaderService.getMetabolicCoefficients() as unknown as Record<string, number>;
  const { normalizedOD, samplingRate } = input;

  // ── HRV features ──
  const gPeaks = findPeaks(normalizedOD.G);
  const rrIntervals: number[] = [];
  for (let i = 1; i < gPeaks.length; i++) {
    rrIntervals.push((gPeaks[i] - gPeaks[i - 1]) / samplingRate * 1000);
  }

  const rmssd = rrIntervals.length > 2
    ? Math.sqrt(rrIntervals.slice(1).reduce((s, v, i) => s + (v - rrIntervals[i]) ** 2, 0) / (rrIntervals.length - 1))
    : 40;

  const rrMean = mean(rrIntervals) || 800;
  const rrStd = stdDev(rrIntervals);
  const lfHfRatio = rrStd > 0 ? Math.max(0.5, Math.min(4, rrMean / (rrStd * 10))) : 1.5;
  const stressIndex = Math.max(0, Math.min(1, 1 - (rmssd / (coeffs.metabolic_rmssd_norm || 60))));

  // ── Metabolic proxies ──
  const rAmplitudes = normalizedOD.R.map((v, i) =>
    i > 0 ? Math.abs(v - normalizedOD.R[i - 1]) : 0
  );
  const pulseAmplitudeVariability = stdDev(rAmplitudes) / (mean(rAmplitudes) || 1);

  const perfusionValues = normalizedOD.G.map((g, i) => {
    const r = normalizedOD.R[i] ?? g;
    return Math.abs(r - g) / (g || 1);
  });
  const peripheralPerfusionChange = stdDev(perfusionValues);

  const spectralSlope = Math.max(-0.5, Math.min(0.5,
    (normalizedOD.R[normalizedOD.R.length - 1] ?? 0.5) - (normalizedOD.R[0] ?? 0.5)
  ));

  const postActivityResponse = Math.max(0, Math.min(1,
    pulseAmplitudeVariability * (coeffs.metabolic_par_scale || 1.2)
  ));

  // ── Recovery features ──
  const halfLen = Math.floor(normalizedOD.G.length / 2);
  const firstHalf = normalizedOD.G.slice(0, halfLen);
  const secondHalf = normalizedOD.G.slice(halfLen);
  const recoverySlope = (mean(secondHalf) - mean(firstHalf)) / (mean(firstHalf) || 1);

  const respirationVariability = variance(
    normalizedOD.B.length > 0 ? normalizedOD.B : [0]
  );

  return {
    hrv: { rmssd, lfHfRatio, stressIndex },
    metabolicProxies: {
      pulseAmplitudeVariability,
      peripheralPerfusionChange,
      spectralSlope,
      postActivityResponse,
    },
    recovery: {
      recoverySlope,
      respirationVariability,
    },
    timestamp: new Date().toISOString(),
  };
}
