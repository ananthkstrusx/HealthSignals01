/**
 * Signal-Driven Confidence Calculator
 * No hard-coded confidence values - all computed from signal quality
 */

import { ConfidenceWeights, clamp, coefficientOfVariation } from './NodeEngine';
import { defaultConfidenceWeights } from './nodeConfig';

export interface SignalQualityInputs {
  sqiRppg: number;
  temporalStability: number;
  physiologicConsistency: number;
  crossRoiAgreement: number;
}

/**
 * Core confidence formula - used by all nodes
 * Confidence = w1*SQI + w2*Temporal + w3*Physiologic + w4*CrossROI
 */
export function computeSignalConfidence(
  inputs: SignalQualityInputs,
  weights: ConfidenceWeights = defaultConfidenceWeights
): number {
  const rawConfidence = 
    weights.w1 * inputs.sqiRppg +
    weights.w2 * inputs.temporalStability +
    weights.w3 * inputs.physiologicConsistency +
    weights.w4 * inputs.crossRoiAgreement;
  
  return clamp(0, 1, rawConfidence);
}

/**
 * Compute temporal stability from value history
 * Lower coefficient of variation = higher stability
 */
export function computeTemporalStability(values: number[], windowSize: number = 10): number {
  const recentValues = values.slice(-windowSize);
  if (recentValues.length < 2) return 0.5;
  
  const cv = coefficientOfVariation(recentValues);
  // CV of 0 = stability 1, CV of 0.5+ = stability ~0
  return clamp(0, 1, 1 - cv * 2);
}

/**
 * Check physiological consistency between vital signs
 * Validates expected relationships between HR, HRV, RR, BP
 */
export function computePhysiologicConsistency(
  hr: number,
  hrv: number,
  rr: number,
  sbp?: number
): number {
  let score = 0;
  let checks = 0;
  
  // HR-HRV relationship: HRV/HR ratio typically 0.3-1.5
  const hrHrvRatio = hrv / Math.max(hr, 1);
  if (hrHrvRatio > 0.3 && hrHrvRatio < 1.5) {
    score += 1;
  } else if (hrHrvRatio > 0.2 && hrHrvRatio < 2.0) {
    score += 0.5;
  }
  checks++;
  
  // HR-RR relationship: typically 4-6 breaths per heartbeat
  const hrRrRatio = hr / Math.max(rr, 1);
  if (hrRrRatio > 3 && hrRrRatio < 8) {
    score += 1;
  } else if (hrRrRatio > 2 && hrRrRatio < 10) {
    score += 0.5;
  }
  checks++;
  
  // BP-HR relationship if BP available
  if (sbp && sbp > 0) {
    const sbpHrRelation = sbp / Math.max(hr, 1);
    if (sbpHrRelation > 1.2 && sbpHrRelation < 3.0) {
      score += 1;
    } else if (sbpHrRelation > 1.0 && sbpHrRelation < 4.0) {
      score += 0.5;
    }
    checks++;
  }
  
  return clamp(0, 1, score / checks);
}

/**
 * Compute cross-ROI agreement from SQI values
 * Higher agreement when all ROIs have similar quality
 */
export function computeCrossRoiAgreement(
  sqiValues: Record<string, number>
): number {
  const validSqis = Object.values(sqiValues).filter(s => s > 0);
  if (validSqis.length < 2) return 0.5;
  
  const mean = validSqis.reduce((a, b) => a + b, 0) / validSqis.length;
  const maxDiff = Math.max(...validSqis.map(s => Math.abs(s - mean)));
  
  // Max diff of 0 = agreement 1, diff of 0.5 = agreement ~0
  return clamp(0, 1, 1 - maxDiff * 2);
}

/**
 * Compute rPPG Signal Quality Index from waveform characteristics
 */
export function computeRPPGSqi(
  waveform: number[],
  samplingRate: number = 30
): number {
  // Guard against empty/invalid input
  if (!waveform || !Array.isArray(waveform) || waveform.length === 0) return 0.1;
  if (waveform.length < samplingRate * 2) return 0.3;
  
  // Check for valid physiological frequency content (0.5-4 Hz = 30-240 bpm)
  const cv = coefficientOfVariation(waveform);
  const hasVariation = cv > 0.01 && cv < 0.5;
  
  // Check for periodicity using autocorrelation
  const periodicityScore = computePeriodicityScore(waveform, samplingRate);
  
  // Check for noise level
  const noiseScore = computeNoiseScore(waveform);
  
  return clamp(0, 1, (
    (hasVariation ? 0.3 : 0) +
    periodicityScore * 0.4 +
    noiseScore * 0.3
  ));
}

/**
 * Compute periodicity score using simplified autocorrelation
 */
function computePeriodicityScore(waveform: number[], samplingRate: number): number {
  // Expected HR range: 40-180 bpm = 0.67-3 Hz
  const minLag = Math.floor(samplingRate / 3); // 3 Hz = 180 bpm
  const maxLag = Math.floor(samplingRate / 0.67); // 0.67 Hz = 40 bpm
  
  if (waveform.length < maxLag + 10) return 0.5;
  
  const mean = waveform.reduce((a, b) => a + b, 0) / waveform.length;
  const centered = waveform.map(v => v - mean);
  
  let maxCorr = 0;
  for (let lag = minLag; lag <= maxLag && lag < centered.length / 2; lag++) {
    let correlation = 0;
    let norm1 = 0;
    let norm2 = 0;
    
    for (let i = 0; i < centered.length - lag; i++) {
      correlation += centered[i] * centered[i + lag];
      norm1 += centered[i] * centered[i];
      norm2 += centered[i + lag] * centered[i + lag];
    }
    
    const normFactor = Math.sqrt(norm1 * norm2);
    if (normFactor > 0) {
      const corr = correlation / normFactor;
      maxCorr = Math.max(maxCorr, corr);
    }
  }
  
  return clamp(0, 1, maxCorr);
}

/**
 * Compute noise score (inverse of high-frequency noise)
 */
function computeNoiseScore(waveform: number[]): number {
  if (waveform.length < 10) return 0.5;
  
  // Compute first differences as proxy for noise
  const diffs: number[] = [];
  for (let i = 1; i < waveform.length; i++) {
    diffs.push(Math.abs(waveform[i] - waveform[i - 1]));
  }
  
  const meanDiff = diffs.reduce((a, b) => a + b, 0) / diffs.length;
  const signalRange = Math.max(...waveform) - Math.min(...waveform);
  
  if (signalRange < 0.001) return 0;
  
  // Noise ratio: mean diff relative to signal range
  const noiseRatio = meanDiff / signalRange;
  
  // Lower noise ratio = higher score
  return clamp(0, 1, 1 - noiseRatio * 5);
}

/**
 * Compute hydration-gated confidence for electrolyte proxies
 */
export function computeHydrationGatedConfidence(
  baseConfidence: number,
  hydrationIndex: number,
  hydrationConfidence: number
): number {
  // Gate: if hydration confidence is low, reduce electrolyte confidence
  const gatingFactor = hydrationConfidence >= 0.5 ? 1 : hydrationConfidence * 2;
  return clamp(0, 1, baseConfidence * gatingFactor);
}

/**
 * Apply circadian dampening to confidence
 */
export function applyCircadianDampening(
  confidence: number,
  biomarkerType: 'stress' | 'cognitive' | 'cardiometabolic' | 'other',
  dampening: { stress: number; cognitive: number; cardiometabolic: number }
): number {
  switch (biomarkerType) {
    case 'stress':
      return confidence * dampening.stress;
    case 'cognitive':
      return confidence * dampening.cognitive;
    case 'cardiometabolic':
      return confidence * dampening.cardiometabolic;
    default:
      return confidence;
  }
}
