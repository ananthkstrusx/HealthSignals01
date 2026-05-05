/**
 * VitalFusion AI - Adaptive ROI Quality Scoring
 * Dynamically evaluates and weights facial ROI signals for optimal fusion.
 */

import { calculateUnifiedSNR } from '../sqi/unifiedSnrCalculator';

export interface ROIScore {
  region: string;
  amplitude: number;
  snr: number;
  periodicity: number;
  qualityScore: number;
}

export interface ROISignal {
  region: string;
  signal: number[];
}

const MIN_QUALITY_THRESHOLD = 0.3;
const SCORING_INTERVAL_FRAMES = 60; // Re-score every ~2s at 30fps

/**
 * Adaptive ROI Quality Scorer.
 * Evaluates multiple facial regions and performs weighted signal fusion.
 */
export class AdaptiveROIScorer {
  private lastScores: ROIScore[] = [];
  private frameCounter = 0;

  /**
   * Score all ROI regions based on signal quality metrics.
   */
  scoreRegions(signals: ROISignal[]): ROIScore[] {
    this.frameCounter++;

    // Only re-compute scores at the scoring interval, or if no scores yet
    if (this.lastScores.length > 0 && this.frameCounter % SCORING_INTERVAL_FRAMES !== 0) {
      return this.lastScores;
    }

    const scores: ROIScore[] = signals.map(({ region, signal }) => {
      if (signal.length < 10) {
        return { region, amplitude: 0, snr: 0, periodicity: 0, qualityScore: 0 };
      }

      const amplitude = computeSignalAmplitude(signal);
      const snr = computeRegionSNR(signal);
      const periodicity = computePeriodicity(signal);

      // Weighted composite score
      const qualityScore = Math.min(1, Math.max(0,
        amplitude * 0.3 + snr * 0.4 + periodicity * 0.3
      ));

      return { region, amplitude, snr, periodicity, qualityScore };
    });

    this.lastScores = scores;

    console.log('📊 ROI Quality Scores:', scores.map(s =>
      `${s.region}: ${s.qualityScore.toFixed(3)} (amp:${s.amplitude.toFixed(2)} snr:${s.snr.toFixed(2)} per:${s.periodicity.toFixed(2)})`
    ));

    return scores;
  }

  /**
   * Fuse multiple ROI signals using quality-weighted averaging.
   * Excludes regions below the quality threshold.
   */
  fuseSignals(signals: ROISignal[], scores: ROIScore[]): number[] {
    // Find the longest signal length
    const maxLen = Math.max(...signals.map(s => s.signal.length));
    if (maxLen === 0) return [];

    const fused = new Array(maxLen).fill(0);
    const weights = new Array(maxLen).fill(0);

    for (let s = 0; s < signals.length; s++) {
      const score = scores[s];
      if (!score || score.qualityScore < MIN_QUALITY_THRESHOLD) continue;

      const w = score.qualityScore;
      const sig = signals[s].signal;

      for (let i = 0; i < sig.length; i++) {
        fused[i] += sig[i] * w;
        weights[i] += w;
      }
    }

    // Normalize
    for (let i = 0; i < maxLen; i++) {
      fused[i] = weights[i] > 0 ? fused[i] / weights[i] : 0;
    }

    const activeRegions = scores.filter(s => s.qualityScore >= MIN_QUALITY_THRESHOLD).length;
    console.log('🔗 ROI Fusion:', {
      totalRegions: signals.length,
      activeRegions,
      bestRegion: scores.reduce((best, s) => s.qualityScore > best.qualityScore ? s : best, scores[0])?.region,
    });

    return fused;
  }

  /**
   * Select the single best ROI signal (no fusion).
   */
  selectBestRegion(signals: ROISignal[], scores: ROIScore[]): { signal: number[]; region: string } {
    let bestIdx = 0;
    let bestScore = -1;

    for (let i = 0; i < scores.length; i++) {
      if (scores[i].qualityScore > bestScore) {
        bestScore = scores[i].qualityScore;
        bestIdx = i;
      }
    }

    return {
      signal: signals[bestIdx]?.signal ?? [],
      region: scores[bestIdx]?.region ?? 'unknown',
    };
  }

  /**
   * Reset scorer state (e.g., on new scan session).
   */
  reset(): void {
    this.lastScores = [];
    this.frameCounter = 0;
  }

  /**
   * Fuse multiple ROI signals using PCA (Principal Component Analysis).
   * Extracts the first principal component as the dominant physiological signal.
   */
  fuseSignalsPCA(signals: ROISignal[]): number[] {
    const validSignals = signals.filter(s => s.signal.length > 0);
    if (validSignals.length === 0) return [];
    if (validSignals.length === 1) return [...validSignals[0].signal];

    const minLen = Math.min(...validSignals.map(s => s.signal.length));
    const numSignals = validSignals.length;

    // Build matrix (each row is a signal, zero-meaned)
    const matrix: number[][] = [];
    const means: number[] = [];
    for (let s = 0; s < numSignals; s++) {
      let mean = 0;
      for (let i = 0; i < minLen; i++) mean += validSignals[s].signal[i];
      mean /= minLen;
      means.push(mean);
      matrix.push(validSignals[s].signal.slice(0, minLen).map(v => v - mean));
    }

    // Compute covariance matrix (numSignals x numSignals)
    const cov: number[][] = Array.from({ length: numSignals }, () => new Array(numSignals).fill(0));
    for (let i = 0; i < numSignals; i++) {
      for (let j = i; j < numSignals; j++) {
        let sum = 0;
        for (let k = 0; k < minLen; k++) sum += matrix[i][k] * matrix[j][k];
        cov[i][j] = sum / minLen;
        cov[j][i] = cov[i][j];
      }
    }

    // Power iteration to find first eigenvector
    let eigenvector = new Array(numSignals).fill(1 / Math.sqrt(numSignals));
    for (let iter = 0; iter < 50; iter++) {
      const next = new Array(numSignals).fill(0);
      for (let i = 0; i < numSignals; i++) {
        for (let j = 0; j < numSignals; j++) {
          next[i] += cov[i][j] * eigenvector[j];
        }
      }
      const norm = Math.sqrt(next.reduce((s, v) => s + v * v, 0));
      if (norm === 0) break;
      eigenvector = next.map(v => v / norm);
    }

    // Project signals onto first PC
    const fused = new Array(minLen).fill(0);
    for (let i = 0; i < minLen; i++) {
      for (let s = 0; s < numSignals; s++) {
        fused[i] += eigenvector[s] * matrix[s][i];
      }
    }

    console.log('🧬 PCA Signal Fusion:', {
      inputSignals: numSignals,
      outputLength: minLen,
      weights: eigenvector.map(w => w.toFixed(3)),
    });

    return fused;
  }
}

/**
 * Compute normalized signal amplitude (peak-to-peak / mean).
 * Returns 0-1 score.
 */
function computeSignalAmplitude(signal: number[]): number {
  let min = Infinity, max = -Infinity, sum = 0;
  for (let i = 0; i < signal.length; i++) {
    if (signal[i] < min) min = signal[i];
    if (signal[i] > max) max = signal[i];
    sum += signal[i];
  }
  const mean = Math.abs(sum / signal.length);
  const peakToPeak = max - min;

  // Normalize: typical rPPG amplitude is 0.1-2% of mean
  const relativeAmplitude = mean > 0 ? peakToPeak / mean : 0;
  return Math.min(1, relativeAmplitude * 20); // Scale so 5% relative = 1.0
}

/**
 * Compute normalized SNR score (0-1).
 */
function computeRegionSNR(signal: number[]): number {
  try {
    const result = calculateUnifiedSNR(signal);
    // Map SNR dB to 0-1: 0dB→0, 20dB→1
    return Math.min(1, Math.max(0, result.snr_db / 20));
  } catch {
    return 0;
  }
}

/**
 * Compute periodicity score via autocorrelation.
 * A periodic (pulsatile) signal has a strong autocorrelation peak
 * at the cardiac period (~0.5-1.5s at 30fps = 15-45 samples).
 */
function computePeriodicity(signal: number[], fps: number = 30): number {
  const n = signal.length;
  if (n < fps) return 0;

  // Remove mean
  let mean = 0;
  for (let i = 0; i < n; i++) mean += signal[i];
  mean /= n;

  // Normalized autocorrelation
  let norm = 0;
  for (let i = 0; i < n; i++) norm += (signal[i] - mean) ** 2;
  if (norm === 0) return 0;

  // Search for peak in cardiac range (40-180 BPM → 0.33-3s → 10-90 samples at 30fps)
  const minLag = Math.floor(fps * 60 / 180); // ~10 samples
  const maxLag = Math.min(n / 2, Math.ceil(fps * 60 / 40)); // ~45 samples

  let bestCorr = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0;
    for (let i = 0; i < n - lag; i++) {
      corr += (signal[i] - mean) * (signal[i + lag] - mean);
    }
    corr /= norm;
    if (corr > bestCorr) bestCorr = corr;
  }

  return Math.min(1, Math.max(0, bestCorr));
}
