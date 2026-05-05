/**
 * Physiological SNR (PSNR) Service — AcuVital One
 *
 * RFC-001 COMPLIANCE:
 *   - PSNR MUST be computed AFTER temporal smoothing (Stage 2)
 *   - PSNR MUST be computed BEFORE Optical Normalization (Stage 3)
 *   - Computing PSNR pre-smoothing is NON-COMPLIANT
 *
 * PSNR = Power(cardiac peak + harmonic) / Power(total non-DC non-respiratory)
 *
 * Method: Welch PSD with Hann windowing, peak-specific harmonic-aware
 *         signal band, rolling median stabilization, motion-gated freeze.
 *
 * Locked thresholds:
 *   PSNR ≥ 0.80  → HIGH
 *   PSNR 0.60–0.79 → MEDIUM
 *   PSNR 0.40–0.59 → LOW
 *   PSNR < 0.40  → INSUFFICIENT
 *
 * PSNR must NEVER increase overall confidence.
 * PSNR < 0.40 → suppress numeric inference.
 * PSNR < 0.60 → EBRA escalation DISABLED.
 */

export type PSNRConfidenceLevel = 'HIGH' | 'MEDIUM' | 'LOW' | 'INSUFFICIENT';

export interface PSNRChannelWeights {
  green: number;
  red: number;
  chrom: number;
}

export interface PSNRResult {
  /** Normalized [0, 1] physiological SNR score */
  psnr: number;
  confidenceLevel: PSNRConfidenceLevel;
  /** True when PSNR rises while OSNR drops (optical artifact) */
  isOpticalArtifact: boolean;
  channelWeights: PSNRChannelWeights;
  /** Power in the cardiac frequency band per channel */
  cardiacBandPower: { green: number; red: number; chrom: number };
  /** Effective cardiac band upper frequency (capped at 2.5 Hz when OSNR < 0.50) */
  cardiacBandUpperHz: number;
  /** Whether EBRA escalation is permitted */
  allowsEBRAEscalation: boolean;
  /** Whether numeric inference is permitted */
  allowsNumericInference: boolean;
}

// ─── Frequency constants ────────────────────────────────────────────────────

const CARDIAC_LOWER_HZ = 0.7;
const CARDIAC_UPPER_HZ_DEFAULT = 3.5;
const CARDIAC_UPPER_HZ_OSNR_CAP = 2.5;

const RESP_LOWER_HZ = 0.1;
const RESP_UPPER_HZ = 0.5;

/** Half-width around detected peak for signal band (Hz) */
const PEAK_HALF_WIDTH_HZ = 0.15;

// ─── PSNR thresholds (locked) ────────────────────────────────────────────────

const PSNR_HIGH = 0.80;
const PSNR_MEDIUM = 0.60;
const PSNR_LOW = 0.40;

// ─── OSNR lighting thresholds ────────────────────────────────────────────────

const OSNR_LOW_THRESHOLD = 0.50;

// ─── Default channel weights ─────────────────────────────────────────────────

const DEFAULT_WEIGHTS: PSNRChannelWeights = {
  green: 0.50,
  red: 0.30,
  chrom: 0.20,
};

// ─── Hann Window ─────────────────────────────────────────────────────────────

function hannWindow(N: number): number[] {
  const w = new Array(N);
  for (let i = 0; i < N; i++) {
    w[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (N - 1)));
  }
  return w;
}

// ─── Welch PSD ───────────────────────────────────────────────────────────────

/**
 * Compute Power Spectral Density using Welch's method.
 * Returns { psd, freqs } where psd[i] is power at freqs[i] Hz.
 *
 * Uses 50% overlapping Hann-windowed segments.
 * Segment length defaults to min(signal.length, fs * 8) — i.e. 8-second windows.
 */
function welchPSD(
  signal: number[],
  fs: number,
  segmentLengthOverride?: number
): { psd: number[]; freqs: number[] } {
  const N = signal.length;
  const segLen = segmentLengthOverride ?? Math.min(N, Math.floor(fs * 8));
  const nfft = segLen;
  const halfNfft = Math.floor(nfft / 2) + 1;
  const hop = Math.floor(segLen / 2); // 50% overlap
  const win = hannWindow(segLen);
  const winPower = win.reduce((s, v) => s + v * v, 0);

  // Accumulator
  const psdAccum = new Float64Array(halfNfft);
  let segCount = 0;

  for (let start = 0; start + segLen <= N; start += hop) {
    // Apply window
    const seg = new Float64Array(segLen);
    for (let i = 0; i < segLen; i++) {
      seg[i] = signal[start + i] * win[i];
    }

    // DFT (real input → half-spectrum)
    for (let k = 0; k < halfNfft; k++) {
      let re = 0, im = 0;
      for (let n = 0; n < segLen; n++) {
        const angle = (2 * Math.PI * k * n) / nfft;
        re += seg[n] * Math.cos(angle);
        im -= seg[n] * Math.sin(angle);
      }
      // One-sided PSD: |X|^2 / (fs * winPower), doubled for one-sided (except DC & Nyquist)
      let power = (re * re + im * im) / (fs * winPower);
      if (k > 0 && k < halfNfft - 1) power *= 2;
      psdAccum[k] += power;
    }
    segCount++;
  }

  // If signal is too short for even one segment, fall back to full-length DFT
  if (segCount === 0) {
    const fallbackWin = hannWindow(N);
    const fallbackWinPower = fallbackWin.reduce((s, v) => s + v * v, 0);
    const halfN = Math.floor(N / 2) + 1;
    const psd = new Float64Array(halfN);
    for (let k = 0; k < halfN; k++) {
      let re = 0, im = 0;
      for (let n = 0; n < N; n++) {
        const angle = (2 * Math.PI * k * n) / N;
        re += signal[n] * fallbackWin[n] * Math.cos(angle);
        im -= signal[n] * fallbackWin[n] * Math.sin(angle);
      }
      let power = (re * re + im * im) / (fs * fallbackWinPower);
      if (k > 0 && k < halfN - 1) power *= 2;
      psd[k] = power;
    }
    const freqs = Array.from({ length: halfN }, (_, k) => (k * fs) / N);
    return { psd: Array.from(psd), freqs };
  }

  // Average
  for (let k = 0; k < halfNfft; k++) psdAccum[k] /= segCount;

  const freqs = Array.from({ length: halfNfft }, (_, k) => (k * fs) / nfft);
  return { psd: Array.from(psdAccum), freqs };
}

// ─── Peak-specific harmonic-aware PSNR from PSD ─────────────────────────────

/**
 * Compute PSNR ratio [0,1] from a Welch PSD.
 *
 * 1. Find dominant peak in cardiac band [cardiacLow, cardiacHigh].
 * 2. Signal power = peak ± PEAK_HALF_WIDTH_HZ + 1st harmonic ± PEAK_HALF_WIDTH_HZ.
 * 3. Noise power = all other bins (excluding DC < RESP_UPPER_HZ).
 * 4. PSNR = signalPower / (signalPower + noisePower).
 */
function psnrFromPSD(
  psd: number[],
  freqs: number[],
  cardiacLow: number,
  cardiacHigh: number
): { ratio: number; cardiacPower: number } {
  // Find peak in cardiac band
  let peakIdx = -1;
  let peakVal = -1;
  for (let i = 0; i < freqs.length; i++) {
    if (freqs[i] >= cardiacLow && freqs[i] <= cardiacHigh && psd[i] > peakVal) {
      peakVal = psd[i];
      peakIdx = i;
    }
  }

  if (peakIdx < 0) {
    return { ratio: 0, cardiacPower: 0 };
  }

  const peakFreq = freqs[peakIdx];
  const harmonicFreq = peakFreq * 2;

  let signalPower = 0;
  let noisePower = 0;

  for (let i = 0; i < freqs.length; i++) {
    const f = freqs[i];
    // Skip DC / respiratory band entirely (don't count as noise)
    if (f < RESP_UPPER_HZ) continue;

    const inPeakBand = Math.abs(f - peakFreq) <= PEAK_HALF_WIDTH_HZ;
    const inHarmonicBand =
      harmonicFreq <= freqs[freqs.length - 1] &&
      Math.abs(f - harmonicFreq) <= PEAK_HALF_WIDTH_HZ;

    if (inPeakBand || inHarmonicBand) {
      signalPower += psd[i];
    } else {
      noisePower += psd[i];
    }
  }

  const total = signalPower + noisePower;
  const ratio = total > 0 ? signalPower / total : 0;

  return { ratio, cardiacPower: signalPower };
}

// ─── CHROM composite ─────────────────────────────────────────────────────────

function buildChromChannel(green: number[], red: number[]): number[] {
  const n = Math.min(green.length, red.length);
  const chrom: number[] = new Array(n);
  const gMean = green.slice(0, n).reduce((a, b) => a + b, 0) / n || 1;
  const rMean = red.slice(0, n).reduce((a, b) => a + b, 0) / n || 1;
  for (let i = 0; i < n; i++) {
    chrom[i] = green[i] / gMean - red[i] / rMean;
  }
  return chrom;
}

// ─── PSNR Stabilizer ─────────────────────────────────────────────────────────

/**
 * Rolling median stabilizer with motion-gated freeze and gradual decay.
 *
 * - Maintains rolling window of last N PSNR values.
 * - Returns median instead of instantaneous value.
 * - On sudden drop > 0.2: decays gradually over 3 samples.
 * - When motionIndex > motionThreshold: freezes (returns last stable value).
 */
export class PSNRStabilizer {
  private history: number[] = [];
  private readonly windowSize: number;
  private readonly motionThreshold: number;
  private lastStable: number = 0;
  private decayCounter: number = 0;
  private decayTarget: number = 0;

  constructor(windowSize = 5, motionThreshold = 0.4) {
    this.windowSize = windowSize;
    this.motionThreshold = motionThreshold;
  }

  /**
   * Feed a new raw PSNR value and optional motion index.
   * Returns the stabilized PSNR.
   */
  update(rawPsnr: number, motionIndex = 0): number {
    // Motion freeze: return last stable value
    if (motionIndex > this.motionThreshold && this.lastStable > 0) {
      return this.lastStable;
    }

    // Sudden drop detection: if drop > 0.2 from last stable, start gradual decay
    if (this.lastStable > 0 && this.lastStable - rawPsnr > 0.2 && this.decayCounter === 0) {
      this.decayCounter = 3;
      this.decayTarget = rawPsnr;
    }

    if (this.decayCounter > 0) {
      // Gradual decay: interpolate from lastStable toward decayTarget
      const t = 1 - this.decayCounter / 3;
      const decayed = this.lastStable + (this.decayTarget - this.lastStable) * t;
      this.decayCounter--;
      if (this.decayCounter === 0) {
        // Decay complete, push the target into history
        this.history.push(this.decayTarget);
      }
      this.lastStable = decayed;
      return decayed;
    }

    // Normal path: push into rolling window
    this.history.push(rawPsnr);
    if (this.history.length > this.windowSize) {
      this.history.shift();
    }

    // Return median
    const sorted = [...this.history].sort((a, b) => a - b);
    const median = sorted[Math.floor(sorted.length / 2)];
    this.lastStable = median;
    return median;
  }

  reset(): void {
    this.history = [];
    this.lastStable = 0;
    this.decayCounter = 0;
  }
}

// ─── Main API ────────────────────────────────────────────────────────────────

export interface PSNRInput {
  /** Smoothed Green channel signal (post-Stage 2 temporal smoothing) */
  smoothedGreen: number[];
  /** Smoothed Red channel signal (post-Stage 2 temporal smoothing) */
  smoothedRed: number[];
  /** Sampling rate in Hz (typically 30) */
  samplingRateHz: number;
  /**
   * Optical SNR from the normalization stage [0, 1].
   * If OSNR < 0.50 → lighting interaction rules apply.
   */
  opticalSNR?: number;
  /**
   * Previous PSNR score (for SNR paradox detection).
   */
  previousPSNR?: number;
  /**
   * Motion index [0, 1]. If > motionThreshold the stabilizer freezes.
   */
  motionIndex?: number;
  /**
   * Optional external stabilizer instance for rolling median across calls.
   */
  stabilizer?: PSNRStabilizer;
}

/**
 * Compute Physiological SNR (PSNR) from smoothed rPPG channels.
 *
 * Uses Welch PSD with Hann windowing, peak-specific + harmonic signal band,
 * optional rolling median stabilization, and motion-gated freeze.
 *
 * RFC-001: MUST be called after Stage 2 (temporal smoothing),
 *          before Stage 3 (optical normalization).
 */
export function computePSNR(input: PSNRInput): PSNRResult {
  const {
    smoothedGreen,
    smoothedRed,
    samplingRateHz,
    opticalSNR = 1.0,
    previousPSNR,
    motionIndex = 0,
    stabilizer,
  } = input;

  const osnrLow = opticalSNR < OSNR_LOW_THRESHOLD;
  const cardiacUpperHz = osnrLow ? CARDIAC_UPPER_HZ_OSNR_CAP : CARDIAC_UPPER_HZ_DEFAULT;

  // ── Channel weights (lighting-aware) ────────────────────────────────────
  const weights: PSNRChannelWeights = {
    green: osnrLow ? DEFAULT_WEIGHTS.green * 0.60 : DEFAULT_WEIGHTS.green,
    red: osnrLow ? DEFAULT_WEIGHTS.red + 0.20 : DEFAULT_WEIGHTS.red,
    chrom: DEFAULT_WEIGHTS.chrom,
  };
  const wTotal = weights.green + weights.red + weights.chrom;
  weights.green /= wTotal;
  weights.red /= wTotal;
  weights.chrom /= wTotal;

  // ── Build CHROM composite ─────────────────────────────────────────────────
  const chrom = buildChromChannel(smoothedGreen, smoothedRed);

  // ── Welch PSD per channel ─────────────────────────────────────────────────
  const psdG = welchPSD(smoothedGreen, samplingRateHz);
  const psdR = welchPSD(smoothedRed, samplingRateHz);
  const psdC = welchPSD(chrom, samplingRateHz);

  // ── Peak-specific harmonic-aware PSNR per channel ─────────────────────────
  const resG = psnrFromPSD(psdG.psd, psdG.freqs, CARDIAC_LOWER_HZ, cardiacUpperHz);
  const resR = psnrFromPSD(psdR.psd, psdR.freqs, CARDIAC_LOWER_HZ, cardiacUpperHz);
  const resC = psnrFromPSD(psdC.psd, psdC.freqs, CARDIAC_LOWER_HZ, cardiacUpperHz);

  // ── Weighted composite PSNR ───────────────────────────────────────────────
  let compositePsnr = weights.green * resG.ratio + weights.red * resR.ratio + weights.chrom * resC.ratio;
  compositePsnr = Math.max(0, Math.min(1, compositePsnr));

  // ── Stabilization (rolling median + motion freeze) ────────────────────────
  let psnr: number;
  if (stabilizer) {
    psnr = stabilizer.update(compositePsnr, motionIndex);
  } else {
    psnr = compositePsnr;
  }
  psnr = Math.max(0, Math.min(1, psnr));

  // ── SNR paradox detection ─────────────────────────────────────────────────
  let isOpticalArtifact = false;
  if (osnrLow && previousPSNR !== undefined && psnr > previousPSNR) {
    isOpticalArtifact = true;
    console.warn('⚠️ PSNR: SNR paradox detected — PSNR rising while OSNR declining.');
  }

  // ── Confidence level mapping (locked thresholds) ──────────────────────────
  let confidenceLevel: PSNRConfidenceLevel;
  if (psnr >= PSNR_HIGH) {
    confidenceLevel = 'HIGH';
  } else if (psnr >= PSNR_MEDIUM) {
    confidenceLevel = 'MEDIUM';
  } else if (psnr >= PSNR_LOW) {
    confidenceLevel = 'LOW';
  } else {
    confidenceLevel = 'INSUFFICIENT';
  }

  if (isOpticalArtifact && (confidenceLevel === 'HIGH' || confidenceLevel === 'MEDIUM')) {
    confidenceLevel = 'LOW';
    console.warn('⚠️ PSNR: Optical artifact override — downgrading confidence to LOW');
  }

  const allowsEBRAEscalation = psnr >= PSNR_MEDIUM && !isOpticalArtifact;
  const allowsNumericInference = psnr >= PSNR_LOW && !isOpticalArtifact;

  console.log('📡 PSNR Computed (Welch+Harmonic):', {
    psnr: psnr.toFixed(3),
    confidenceLevel,
    cardiacUpperHz,
    channelRatios: { g: resG.ratio.toFixed(3), r: resR.ratio.toFixed(3), c: resC.ratio.toFixed(3) },
    weights: { g: weights.green.toFixed(2), r: weights.red.toFixed(2), c: weights.chrom.toFixed(2) },
    osnrLow,
    isOpticalArtifact,
    stabilized: !!stabilizer,
  });

  return {
    psnr,
    confidenceLevel,
    isOpticalArtifact,
    channelWeights: weights,
    cardiacBandPower: { green: resG.cardiacPower, red: resR.cardiacPower, chrom: resC.cardiacPower },
    cardiacBandUpperHz: cardiacUpperHz,
    allowsEBRAEscalation,
    allowsNumericInference,
  };
}

// ─── Display eligibility helpers (unchanged) ─────────────────────────────────

export function psnrToDisplayEligibility(
  psnrLevel: PSNRConfidenceLevel
): 'hidden' | 'trend_only' | 'numeric_range' {
  switch (psnrLevel) {
    case 'HIGH':
    case 'MEDIUM':
      return 'numeric_range';
    case 'LOW':
      return 'trend_only';
    case 'INSUFFICIENT':
      return 'hidden';
  }
}

export function mergePSNRWithSQIGating(
  sqiVisibility: 'hide' | 'trend_only' | 'numeric_range',
  psnrLevel: PSNRConfidenceLevel
): 'hide' | 'trend_only' | 'numeric_range' {
  const psnrVisibility = psnrToDisplayEligibility(psnrLevel);
  const rank = { hidden: 0, hide: 0, trend_only: 1, numeric_range: 2 };
  const psnrRank = rank[psnrVisibility === 'hidden' ? 'hide' : psnrVisibility];
  const sqiRank = rank[sqiVisibility];
  const minRank = Math.min(psnrRank, sqiRank);
  if (minRank <= 0) return 'hide';
  if (minRank === 1) return 'trend_only';
  return 'numeric_range';
}
