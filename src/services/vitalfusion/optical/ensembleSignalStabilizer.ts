/**
 * VitalFusion AI - Ensemble Signal Stabilizer
 * 7-step pipeline: green-channel dominance → temporal coherence filtering →
 * ensemble generation → signal selection → Kalman stabilization →
 * final bandpass → result output.
 *
 * Composes existing modules — no algorithm duplication.
 */

import { applyPixelCoherenceWeighting } from './pixelCoherenceWeighting';
import { KalmanHRTracker } from './kalmanHRTracker';
import { applyAdaptiveBandpass } from './adaptiveBandpass';

// ── Types ────────────────────────────────────────────────────────────────────

export interface CandidateSignal {
  /** Human-readable source label */
  source: string;
  /** Temporal signal array (one value per frame) */
  signal: number[];
}

export interface HRVMetrics {
  sdnn: number;    // ms
  rmssd: number;   // ms
  pnn50: number;   // %
  meanRR: number;  // ms
}

export interface EnsembleResult {
  pulseWaveform: number[];
  heartRate: number;
  hrvMetrics: HRVMetrics;
  confidence: number;       // 0–1
  snr: number;              // dB
  selectedSource: string;
  candidateScores: { source: string; score: number }[];
}

interface CandidateScore {
  source: string;
  signal: number[];
  snr: number;
  periodicity: number;
  peakStability: number;
  composite: number;
}

// ── Constants ────────────────────────────────────────────────────────────────

const COHERENCE_THRESHOLD = 0.5;
const HR_BAND_LOW = 0.7;   // Hz → 42 bpm
const HR_BAND_HIGH = 4.0;  // Hz → 240 bpm

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Z-normalize a signal to zero mean, unit variance */
function zNormalize(signal: number[]): number[] {
  const n = signal.length;
  if (n < 2) return signal.slice();

  let sum = 0;
  for (let i = 0; i < n; i++) sum += signal[i];
  const mean = sum / n;

  let variance = 0;
  for (let i = 0; i < n; i++) variance += (signal[i] - mean) ** 2;
  const std = Math.sqrt(variance / n);

  if (std < 1e-12) return new Array(n).fill(0);
  return signal.map(v => (v - mean) / std);
}

/** Compute SNR in dB within the cardiac band */
function computeSignalSNR(signal: number[], fps: number): number {
  const n = signal.length;
  if (n < 8) return 0;

  // Simple FFT via DFT (sufficient for short signals)
  const freqResolution = fps / n;
  const power = new Float64Array(Math.floor(n / 2));

  for (let k = 0; k < power.length; k++) {
    let re = 0, im = 0;
    for (let t = 0; t < n; t++) {
      const angle = (2 * Math.PI * k * t) / n;
      re += signal[t] * Math.cos(angle);
      im -= signal[t] * Math.sin(angle);
    }
    power[k] = (re * re + im * im) / (n * n);
  }

  // Find peak in cardiac band
  const kLow = Math.max(1, Math.floor(HR_BAND_LOW / freqResolution));
  const kHigh = Math.min(power.length - 1, Math.ceil(HR_BAND_HIGH / freqResolution));

  let peakPower = 0;
  let peakK = kLow;
  for (let k = kLow; k <= kHigh; k++) {
    if (power[k] > peakPower) {
      peakPower = power[k];
      peakK = k;
    }
  }

  // Signal power = peak ± 1 bin; noise = rest of cardiac band
  let signalPower = 0;
  let noisePower = 0;
  for (let k = kLow; k <= kHigh; k++) {
    if (Math.abs(k - peakK) <= 1) {
      signalPower += power[k];
    } else {
      noisePower += power[k];
    }
  }

  if (noisePower < 1e-15) return 30; // essentially no noise
  return 10 * Math.log10(signalPower / noisePower);
}

/** Compute periodicity via autocorrelation peak in cardiac range */
function computePeriodicity(signal: number[], fps: number): number {
  const n = signal.length;
  if (n < fps) return 0;

  let mean = 0;
  for (let i = 0; i < n; i++) mean += signal[i];
  mean /= n;

  let norm = 0;
  for (let i = 0; i < n; i++) norm += (signal[i] - mean) ** 2;
  if (norm === 0) return 0;

  const minLag = Math.floor(fps / HR_BAND_HIGH);
  const maxLag = Math.min(Math.floor(n / 2), Math.ceil(fps / HR_BAND_LOW));

  let bestCorr = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0;
    for (let i = 0; i < n - lag; i++) {
      corr += (signal[i] - mean) * (signal[i + lag] - mean);
    }
    corr /= norm;
    if (corr > bestCorr) bestCorr = corr;
  }

  return bestCorr; // 0–1
}

/** Compute peak stability: inverse of normalized IPI variance */
function computePeakStability(signal: number[], fps: number): number {
  // Find peaks (simple zero-crossing of derivative)
  const peaks: number[] = [];
  for (let i = 1; i < signal.length - 1; i++) {
    if (signal[i] > signal[i - 1] && signal[i] >= signal[i + 1]) {
      // Only consider peaks above mean
      peaks.push(i);
    }
  }

  if (peaks.length < 3) return 0;

  // Inter-peak intervals in ms
  const ipis: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    ipis.push(((peaks[i] - peaks[i - 1]) / fps) * 1000);
  }

  // Filter to plausible cardiac IPIs (300–1500 ms → 40–200 bpm)
  const cardiac = ipis.filter(v => v >= 300 && v <= 1500);
  if (cardiac.length < 2) return 0;

  let mean = 0;
  for (const v of cardiac) mean += v;
  mean /= cardiac.length;

  let variance = 0;
  for (const v of cardiac) variance += (v - mean) ** 2;
  variance /= cardiac.length;

  const cv = Math.sqrt(variance) / mean; // coefficient of variation
  // Convert to 0–1 score (lower CV = higher stability)
  return Math.max(0, Math.min(1, 1 - cv));
}

/** Extract HRV metrics from peak positions */
function extractHRVMetrics(signal: number[], fps: number): HRVMetrics {
  const peaks: number[] = [];
  for (let i = 1; i < signal.length - 1; i++) {
    if (signal[i] > signal[i - 1] && signal[i] >= signal[i + 1]) {
      peaks.push(i);
    }
  }

  const rrIntervals: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    const rr = ((peaks[i] - peaks[i - 1]) / fps) * 1000;
    if (rr >= 300 && rr <= 1500) rrIntervals.push(rr);
  }

  if (rrIntervals.length < 2) {
    return { sdnn: 0, rmssd: 0, pnn50: 0, meanRR: 0 };
  }

  // Mean RR
  let meanRR = 0;
  for (const rr of rrIntervals) meanRR += rr;
  meanRR /= rrIntervals.length;

  // SDNN
  let sdnnSum = 0;
  for (const rr of rrIntervals) sdnnSum += (rr - meanRR) ** 2;
  const sdnn = Math.sqrt(sdnnSum / rrIntervals.length);

  // RMSSD
  let rmssdSum = 0;
  for (let i = 1; i < rrIntervals.length; i++) {
    rmssdSum += (rrIntervals[i] - rrIntervals[i - 1]) ** 2;
  }
  const rmssd = Math.sqrt(rmssdSum / (rrIntervals.length - 1));

  // pNN50
  let nn50 = 0;
  for (let i = 1; i < rrIntervals.length; i++) {
    if (Math.abs(rrIntervals[i] - rrIntervals[i - 1]) > 50) nn50++;
  }
  const pnn50 = (nn50 / (rrIntervals.length - 1)) * 100;

  return {
    sdnn: Math.round(sdnn * 10) / 10,
    rmssd: Math.round(rmssd * 10) / 10,
    pnn50: Math.round(pnn50 * 10) / 10,
    meanRR: Math.round(meanRR * 10) / 10
  };
}

/** Estimate HR from dominant frequency */
function estimateHR(signal: number[], fps: number): number {
  const n = signal.length;
  if (n < 8) return 0;

  const freqRes = fps / n;
  const kLow = Math.max(1, Math.floor(HR_BAND_LOW / freqRes));
  const kHigh = Math.min(Math.floor(n / 2) - 1, Math.ceil(HR_BAND_HIGH / freqRes));

  let bestPower = 0;
  let bestK = kLow;

  for (let k = kLow; k <= kHigh; k++) {
    let re = 0, im = 0;
    for (let t = 0; t < n; t++) {
      const angle = (2 * Math.PI * k * t) / n;
      re += signal[t] * Math.cos(angle);
      im -= signal[t] * Math.sin(angle);
    }
    const p = re * re + im * im;
    if (p > bestPower) {
      bestPower = p;
      bestK = k;
    }
  }

  return bestK * freqRes * 60; // Hz → bpm
}

// ── Main Class ───────────────────────────────────────────────────────────────

export class EnsembleSignalStabilizer {
  private kalman: KalmanHRTracker;
  private lastCoherenceUpdate = 0;
  private coherenceIntervalMs: number;

  constructor(coherenceIntervalMs: number = 3000) {
    this.kalman = new KalmanHRTracker();
    this.coherenceIntervalMs = coherenceIntervalMs;
  }

  /**
   * Process an ensemble of candidate signals through the 7-step pipeline.
   *
   * @param candidates - Array of candidate signals from different sources/methods
   * @param pixelSignals - Per-pixel temporal signals for coherence weighting (optional)
   * @param fps - Sampling rate in Hz
   */
  process(
    candidates: CandidateSignal[],
    pixelSignals: number[][] | null,
    fps: number = 30
  ): EnsembleResult {
    if (candidates.length === 0) {
      return this.emptyResult();
    }

    // ── Step 1: Z-normalize all candidates (green-channel dominance assumed first) ──
    const normalized = candidates.map(c => ({
      source: c.source,
      signal: zNormalize(c.signal)
    }));

    // ── Step 2: Temporal coherence pixel filtering ──
    let coherenceWeightedSignal: number[] | null = null;
    if (pixelSignals && pixelSignals.length > 0) {
      const now = performance.now();
      const shouldUpdate = (now - this.lastCoherenceUpdate) >= this.coherenceIntervalMs
        || this.lastCoherenceUpdate === 0;

      if (shouldUpdate) {
        const result = applyPixelCoherenceWeighting(pixelSignals, COHERENCE_THRESHOLD);
        coherenceWeightedSignal = result.weightedSignal;
        this.lastCoherenceUpdate = now;

        // Add coherence-filtered signal as an additional candidate
        if (result.coherentPixelCount > 0) {
          normalized.push({
            source: 'coherence-weighted',
            signal: zNormalize(coherenceWeightedSignal)
          });
        }
      }
    }

    // ── Step 3 & 4: Score all candidates and select best ──
    const scores: CandidateScore[] = normalized.map(c => {
      const snr = computeSignalSNR(c.signal, fps);
      const periodicity = computePeriodicity(c.signal, fps);
      const peakStability = computePeakStability(c.signal, fps);

      // Composite: weighted combination
      const composite = snr * 0.4 + periodicity * 30 + peakStability * 30;

      return {
        source: c.source,
        signal: c.signal,
        snr,
        periodicity,
        peakStability,
        composite
      };
    });

    // Sort by composite score descending
    scores.sort((a, b) => b.composite - a.composite);

    // Select best, or weighted-average top 2 if close
    let finalSignal: number[];
    let selectedSource: string;

    if (scores.length >= 2 && scores[1].composite > scores[0].composite * 0.85) {
      // Top 2 are close — weighted average
      const w1 = scores[0].composite;
      const w2 = scores[1].composite;
      const wTotal = w1 + w2;
      const T = scores[0].signal.length;
      finalSignal = new Array(T);
      for (let t = 0; t < T; t++) {
        finalSignal[t] = (scores[0].signal[t] * w1 + scores[1].signal[t] * w2) / wTotal;
      }
      selectedSource = `${scores[0].source}+${scores[1].source}`;
    } else {
      finalSignal = scores[0].signal;
      selectedSource = scores[0].source;
    }

    // ── Step 5: Kalman stabilization ──
    const rawHR = estimateHR(finalSignal, fps);
    const snrForKalman = computeSignalSNR(finalSignal, fps);
    const smoothedHR = this.kalman.update(rawHR, Math.max(1, snrForKalman));

    // ── Step 6: Final adaptive bandpass ──
    const bandpassResult = applyAdaptiveBandpass(
      finalSignal,
      fps,
      smoothedHR
    );
    const pulseWaveform = bandpassResult.filtered;

    // ── Step 7: Compute output metrics ──
    const finalSNR = computeSignalSNR(pulseWaveform, fps);
    const hrvMetrics = extractHRVMetrics(pulseWaveform, fps);

    // Confidence: combine SNR, periodicity, peak stability
    const bestScore = scores[0];
    const confidence = Math.max(0, Math.min(1,
      (bestScore.periodicity * 0.4) +
      (bestScore.peakStability * 0.3) +
      (Math.min(finalSNR, 20) / 20 * 0.3)
    ));

    console.log('🎼 Ensemble Signal Stabilizer:', {
      candidates: scores.length,
      selected: selectedSource,
      rawHR: Math.round(rawHR),
      smoothedHR: Math.round(smoothedHR),
      snr: finalSNR.toFixed(1) + ' dB',
      confidence: (confidence * 100).toFixed(0) + '%'
    });

    return {
      pulseWaveform,
      heartRate: Math.round(smoothedHR * 10) / 10,
      hrvMetrics,
      confidence: Math.round(confidence * 1000) / 1000,
      snr: Math.round(finalSNR * 10) / 10,
      selectedSource,
      candidateScores: scores.map(s => ({ source: s.source, score: Math.round(s.composite * 100) / 100 }))
    };
  }

  /** Reset internal state */
  reset(): void {
    this.kalman.reset();
    this.lastCoherenceUpdate = 0;
  }

  private emptyResult(): EnsembleResult {
    return {
      pulseWaveform: [],
      heartRate: 0,
      hrvMetrics: { sdnn: 0, rmssd: 0, pnn50: 0, meanRR: 0 },
      confidence: 0,
      snr: 0,
      selectedSource: 'none',
      candidateScores: []
    };
  }
}
