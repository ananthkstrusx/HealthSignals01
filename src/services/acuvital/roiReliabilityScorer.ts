/**
 * AcuVital One — ROI Reliability Scorer (Phase B)
 * 
 * Computes per-ROI reliability scores based on:
 * - SQI per region
 * - Motion stability per region
 * - Signal amplitude per region
 * - Skin exposure ratio
 */

import type { ROISignal, ROIRegion } from './multiRoiExtractor';
import { ROI_WEIGHTS } from './multiRoiExtractor';

export interface ROIReliabilityScore {
  region: ROIRegion;
  sqiScore: number;       // 0-1
  motionStability: number; // 0-1
  signalAmplitude: number; // 0-1
  skinExposure: number;    // 0-1
  overallReliability: number; // weighted composite 0-1
}

// Component weights for reliability scoring
const RELIABILITY_WEIGHTS = {
  sqi: 0.35,
  motion: 0.25,
  amplitude: 0.25,
  skinExposure: 0.15,
};

/**
 * Compute reliability score for a single ROI signal.
 */
export function scoreROIReliability(
  roiSignal: ROISignal,
  motionScore: number // global or per-ROI motion score (0=still, 1=high motion)
): ROIReliabilityScore {
  const sqiScore = computeROISQI(roiSignal);
  const motionStability = Math.max(0, 1 - motionScore);
  const signalAmplitude = computeSignalAmplitude(roiSignal.G);
  const skinExposure = roiSignal.skinExposure;

  const overallReliability =
    RELIABILITY_WEIGHTS.sqi * sqiScore +
    RELIABILITY_WEIGHTS.motion * motionStability +
    RELIABILITY_WEIGHTS.amplitude * signalAmplitude +
    RELIABILITY_WEIGHTS.skinExposure * skinExposure;

  return {
    region: roiSignal.region,
    sqiScore,
    motionStability,
    signalAmplitude,
    skinExposure,
    overallReliability: Math.max(0, Math.min(1, overallReliability)),
  };
}

/**
 * Score all ROIs and return reliability-weighted scores.
 */
export function scoreAllROIs(
  roiSignals: ROISignal[],
  motionScores: number[] | number // per-ROI or global
): ROIReliabilityScore[] {
  return roiSignals.map((roi, idx) => {
    const motion = Array.isArray(motionScores)
      ? (motionScores[idx] ?? 0)
      : motionScores;
    return scoreROIReliability(roi, motion);
  });
}

/**
 * Get effective weight for a ROI (reliability × base weight).
 */
export function getEffectiveROIWeight(
  reliability: ROIReliabilityScore
): number {
  const baseWeight = ROI_WEIGHTS[reliability.region] ?? 1.0;
  return baseWeight * reliability.overallReliability;
}

/**
 * Compute a simple SQI for a single ROI based on signal periodicity and SNR.
 */
function computeROISQI(roi: ROISignal): number {
  if (roi.G.length < 10) return 0;

  // Signal-to-noise proxy: amplitude of periodic component vs total variance
  const mean = roi.G.reduce((a, b) => a + b, 0) / roi.G.length;
  const variance = roi.G.reduce((sum, v) => sum + (v - mean) ** 2, 0) / roi.G.length;
  if (variance === 0) return 0;

  // Periodicity: count zero crossings of detrended signal
  let crossings = 0;
  for (let i = 1; i < roi.G.length; i++) {
    if ((roi.G[i - 1] - mean) * (roi.G[i] - mean) < 0) crossings++;
  }

  // Expected crossings for 60-100 bpm at ~30fps: ~4-7 per second × duration
  const durationEstimate = roi.G.length / 30; // Approximate fps
  const expectedCrossings = durationEstimate * 2.5; // ~75 bpm → 2.5 crossings/sec
  const periodicityScore = expectedCrossings > 0
    ? Math.min(1, crossings / expectedCrossings)
    : 0;

  // Amplitude adequacy
  const amplitude = computeSignalAmplitude(roi.G);

  return 0.5 * periodicityScore + 0.5 * amplitude;
}

/**
 * Compute normalized signal amplitude (0-1).
 */
function computeSignalAmplitude(signal: number[]): number {
  if (signal.length === 0) return 0;
  const min = Math.min(...signal);
  const max = Math.max(...signal);
  const range = max - min;
  // Normalize: good cardiac signal in mean-pixel space has amplitude ~2-20
  return Math.min(1, range / 20);
}
