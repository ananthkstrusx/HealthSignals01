/**
 * VitalFusion AI - Adaptive Bandpass Filter
 * Dynamically narrows the bandpass around the detected HR frequency.
 * Updates center frequency every ~3 seconds. Falls back to full 0.7–4Hz if no clear peak.
 */

const FULL_BAND_LOW = 0.7;
const FULL_BAND_HIGH = 4.0;
const MIN_BANDWIDTH = 0.2; // Hz — minimum half-width
const DEFAULT_HALF_WIDTH = 0.2;
const UPDATE_INTERVAL_FRAMES = 90; // ~3s at 30fps

export interface AdaptiveBandpassResult {
  filtered: number[];
  centerFreq: number;
  bandwidth: number;
  usingFullBand: boolean;
}

/**
 * Detect dominant frequency in signal via autocorrelation within the cardiac band.
 */
function detectDominantFrequency(signal: number[], fps: number): number | null {
  const n = signal.length;
  if (n < fps) return null;

  // Remove mean
  let mean = 0;
  for (let i = 0; i < n; i++) mean += signal[i];
  mean /= n;

  let norm = 0;
  for (let i = 0; i < n; i++) norm += (signal[i] - mean) ** 2;
  if (norm === 0) return null;

  const minLag = Math.floor(fps / FULL_BAND_HIGH); // ~7 at 30fps
  const maxLag = Math.min(Math.floor(n / 2), Math.ceil(fps / FULL_BAND_LOW)); // ~43 at 30fps

  let bestCorr = 0;
  let bestLag = 0;

  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0;
    for (let i = 0; i < n - lag; i++) {
      corr += (signal[i] - mean) * (signal[i + lag] - mean);
    }
    corr /= norm;
    if (corr > bestCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
  }

  // Require minimum correlation strength for a clear peak
  if (bestCorr < 0.3 || bestLag === 0) return null;

  return fps / bestLag; // Hz
}

/**
 * Apply a first-order IIR bandpass filter with given cutoffs.
 */
function applyIIRBandpass(
  signal: number[],
  fps: number,
  lowCutoff: number,
  highCutoff: number
): number[] {
  const filtered = new Float64Array(signal.length);

  // High-pass (remove below lowCutoff)
  const alphaHigh = 1 / (1 + fps / (2 * Math.PI * lowCutoff));
  filtered[0] = signal[0];
  for (let i = 1; i < signal.length; i++) {
    filtered[i] = alphaHigh * (filtered[i - 1] + signal[i] - signal[i - 1]);
  }

  // Low-pass (remove above highCutoff)
  const alphaLow = (2 * Math.PI * highCutoff) / (fps + 2 * Math.PI * highCutoff);
  const output = new Float64Array(signal.length);
  output[0] = filtered[0];
  for (let i = 1; i < signal.length; i++) {
    output[i] = alphaLow * filtered[i] + (1 - alphaLow) * output[i - 1];
  }

  return Array.from(output);
}

/**
 * Apply adaptive bandpass filtering.
 * Centers the filter around detected HR peak ± halfWidth.
 * Falls back to full 0.7–4Hz band if no clear peak is found.
 *
 * @param signal - input temporal signal
 * @param fps - sampling rate
 * @param previousHR - previously detected HR in bpm (optional hint)
 * @param halfWidth - filter half-width in Hz
 */
export function applyAdaptiveBandpass(
  signal: number[],
  fps: number = 30,
  previousHR?: number,
  halfWidth: number = DEFAULT_HALF_WIDTH
): AdaptiveBandpassResult {
  const hw = Math.max(MIN_BANDWIDTH, halfWidth);

  // Try to detect dominant frequency
  let centerFreq = detectDominantFrequency(signal, fps);

  // Use previous HR as hint if detection fails
  if (centerFreq === null && previousHR !== undefined && previousHR > 0) {
    const hintFreq = previousHR / 60;
    if (hintFreq >= FULL_BAND_LOW && hintFreq <= FULL_BAND_HIGH) {
      centerFreq = hintFreq;
    }
  }

  // If still no peak, fall back to full band
  if (centerFreq === null) {
    const filtered = applyIIRBandpass(signal, fps, FULL_BAND_LOW, FULL_BAND_HIGH);
    console.log('🎛️ Adaptive Bandpass: full band (no clear peak)');
    return {
      filtered,
      centerFreq: (FULL_BAND_LOW + FULL_BAND_HIGH) / 2,
      bandwidth: FULL_BAND_HIGH - FULL_BAND_LOW,
      usingFullBand: true
    };
  }

  // Narrow band around detected frequency
  const low = Math.max(FULL_BAND_LOW, centerFreq - hw);
  const high = Math.min(FULL_BAND_HIGH, centerFreq + hw);

  const filtered = applyIIRBandpass(signal, fps, low, high);

  console.log('🎛️ Adaptive Bandpass:', {
    center: centerFreq.toFixed(2) + ' Hz',
    range: `${low.toFixed(2)}–${high.toFixed(2)} Hz`,
    hrEstimate: Math.round(centerFreq * 60) + ' bpm'
  });

  return {
    filtered,
    centerFreq,
    bandwidth: high - low,
    usingFullBand: false
  };
}
