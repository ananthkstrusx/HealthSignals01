/**
 * Unified SNR Calculator for VitalFusion
 * Single source of truth for Signal-to-Noise Ratio calculations
 *
 * Primary method: Frequency-domain Welch PSD (signals >= 64 samples)
 * Fallback: Differential noise estimation (short signals)
 *
 * The frequency-domain method uses Hann-windowed Welch PSD with
 * peak-specific + harmonic signal band detection in the cardiac range.
 */

export interface SNRCalculationResult {
  snr_db: number;           // SNR in decibels (typical range: 0-30 dB)
  snr_ratio: number;        // Linear ratio (for legacy compatibility)
  signalPower: number;
  noisePower: number;
  isValid: boolean;
  method: 'differential' | 'frequency' | 'fallback';
}

// ─── Welch PSD internals ─────────────────────────────────────────────────────

function hannWindow(N: number): number[] {
  const w = new Array(N);
  for (let i = 0; i < N; i++) {
    w[i] = 0.5 * (1 - Math.cos((2 * Math.PI * i) / (N - 1)));
  }
  return w;
}

/**
 * Welch PSD — same algorithm as psnrService but self-contained here
 * so the unified calculator has no cross-service dependency.
 */
function welchPSD(
  signal: number[],
  fs: number
): { psd: number[]; freqs: number[] } {
  const N = signal.length;
  const segLen = Math.min(N, Math.floor(fs * 8));
  const nfft = segLen;
  const halfNfft = Math.floor(nfft / 2) + 1;
  const hop = Math.floor(segLen / 2);
  const win = hannWindow(segLen);
  const winPower = win.reduce((s, v) => s + v * v, 0);

  const psdAccum = new Float64Array(halfNfft);
  let segCount = 0;

  for (let start = 0; start + segLen <= N; start += hop) {
    const seg = new Float64Array(segLen);
    for (let i = 0; i < segLen; i++) {
      seg[i] = signal[start + i] * win[i];
    }
    for (let k = 0; k < halfNfft; k++) {
      let re = 0, im = 0;
      for (let n = 0; n < segLen; n++) {
        const angle = (2 * Math.PI * k * n) / nfft;
        re += seg[n] * Math.cos(angle);
        im -= seg[n] * Math.sin(angle);
      }
      let power = (re * re + im * im) / (fs * winPower);
      if (k > 0 && k < halfNfft - 1) power *= 2;
      psdAccum[k] += power;
    }
    segCount++;
  }

  if (segCount === 0) {
    // Full-signal fallback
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
    return {
      psd: Array.from(psd),
      freqs: Array.from({ length: halfN }, (_, k) => (k * fs) / N),
    };
  }

  for (let k = 0; k < halfNfft; k++) psdAccum[k] /= segCount;
  return {
    psd: Array.from(psdAccum),
    freqs: Array.from({ length: halfNfft }, (_, k) => (k * fs) / nfft),
  };
}

// ─── Frequency-domain SNR ────────────────────────────────────────────────────

const HR_LOWER_HZ = 0.7;
const HR_UPPER_HZ = 4.0;
const RESP_UPPER_HZ = 0.5;
const PEAK_HALF_WIDTH = 0.15;

/**
 * Frequency-domain SNR using Welch PSD with harmonic awareness.
 * Signal = peak ± 0.15 Hz + 1st harmonic ± 0.15 Hz in cardiac band.
 * Noise = everything else above respiratory cutoff.
 */
function calculateFrequencyDomainSNRInternal(
  signal: number[],
  fps: number
): SNRCalculationResult {
  const { psd, freqs } = welchPSD(signal, fps);

  // Find peak in cardiac band
  let peakIdx = -1;
  let peakVal = -1;
  for (let i = 0; i < freqs.length; i++) {
    if (freqs[i] >= HR_LOWER_HZ && freqs[i] <= HR_UPPER_HZ && psd[i] > peakVal) {
      peakVal = psd[i];
      peakIdx = i;
    }
  }

  if (peakIdx < 0) {
    return { snr_db: 0, snr_ratio: 1, signalPower: 0, noisePower: 0, isValid: false, method: 'frequency' };
  }

  const peakFreq = freqs[peakIdx];
  const harmonicFreq = peakFreq * 2;

  let signalPower = 0;
  let noisePower = 0;

  for (let i = 0; i < freqs.length; i++) {
    const f = freqs[i];
    if (f < RESP_UPPER_HZ) continue; // skip DC + respiratory

    const inPeak = Math.abs(f - peakFreq) <= PEAK_HALF_WIDTH;
    const inHarmonic = harmonicFreq <= freqs[freqs.length - 1] && Math.abs(f - harmonicFreq) <= PEAK_HALF_WIDTH;

    if (inPeak || inHarmonic) {
      signalPower += psd[i];
    } else {
      noisePower += psd[i];
    }
  }

  noisePower = Math.max(1e-10, noisePower);
  signalPower = Math.max(1e-10, signalPower);

  let snr_db = 10 * Math.log10(signalPower / noisePower);
  snr_db = Math.max(-10, Math.min(40, snr_db));

  return {
    snr_db,
    snr_ratio: Math.sqrt(Math.max(0, signalPower / noisePower)),
    signalPower,
    noisePower,
    isValid: snr_db > 0,
    method: 'frequency',
  };
}

// ─── Time-domain differential (fallback for short signals) ───────────────────

function calculateDifferentialSNR(signal: number[]): SNRCalculationResult {
  if (!signal || signal.length < 10) {
    return { snr_db: 0, snr_ratio: 1, signalPower: 0, noisePower: 0, isValid: false, method: 'fallback' };
  }

  const n = signal.length;
  const mean = signal.reduce((sum, val) => sum + val, 0) / n;

  let totalVariance = 0;
  for (let i = 0; i < n; i++) totalVariance += (signal[i] - mean) ** 2;
  totalVariance /= n;

  let diffVariance = 0;
  for (let i = 1; i < n; i++) diffVariance += (signal[i] - signal[i - 1]) ** 2;
  diffVariance /= n - 1;

  const noisePower = Math.max(1e-10, diffVariance / 2);
  const signalPower = Math.max(1e-10, Math.max(0, totalVariance - noisePower));

  let snr_db = 10 * Math.log10(signalPower / noisePower);
  snr_db = Math.max(-10, Math.min(40, snr_db));

  return {
    snr_db,
    snr_ratio: Math.sqrt(Math.max(0, signalPower / noisePower)),
    signalPower,
    noisePower,
    isValid: snr_db > 0,
    method: 'differential',
  };
}

// ─── Public API ──────────────────────────────────────────────────────────────

/**
 * Primary SNR calculation.
 * Uses frequency-domain Welch PSD for signals >= 64 samples,
 * falls back to differential noise estimation for shorter signals.
 *
 * @param signal Input signal array
 * @param fps Sampling rate in Hz (default 30)
 */
export function calculateUnifiedSNR(signal: number[], fps = 30): SNRCalculationResult {
  if (!signal || signal.length < 10) {
    return { snr_db: 0, snr_ratio: 1, signalPower: 0, noisePower: 0, isValid: false, method: 'fallback' };
  }

  if (signal.length >= 64) {
    return calculateFrequencyDomainSNRInternal(signal, fps);
  }

  return calculateDifferentialSNR(signal);
}

/**
 * Frequency-domain SNR (explicit API, kept for backward compat).
 */
export function calculateFrequencyDomainSNR(
  signal: number[],
  fps: number = 30,
  _hrRangeHz: [number, number] = [0.5, 4.0]
): SNRCalculationResult {
  if (!signal || signal.length < 64) {
    return calculateUnifiedSNR(signal, fps);
  }
  return calculateFrequencyDomainSNRInternal(signal, fps);
}

/** Convenience: get SNR in dB */
export function getSNRdB(signal: number[], fps = 30): number {
  return calculateUnifiedSNR(signal, fps).snr_db;
}

/** Convenience: get SNR as linear ratio (legacy compatibility) */
export function getSNRRatio(signal: number[], fps = 30): number {
  return calculateUnifiedSNR(signal, fps).snr_ratio;
}

/** Validate if signal has acceptable SNR */
export function hasAcceptableSNR(signal: number[], minSnrDb = 3, fps = 30): boolean {
  return calculateUnifiedSNR(signal, fps).snr_db >= minSnrDb;
}
