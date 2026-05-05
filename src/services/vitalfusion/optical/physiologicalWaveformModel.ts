/**
 * VitalFusion AI — Population-Based Physiological Waveform Model
 *
 * Reference pulse template generation, morphological feature extraction,
 * pattern matching, confidence weighting, adaptive correction, and
 * population calibration for camera-based vital measurements.
 */

// ─── Types ──────────────────────────────────────────────────────────────────

export interface WaveformFeatures {
  peakToPeakAmplitude: number;
  periodicity: number;          // autocorrelation peak strength 0-1
  peakSharpness: number;        // curvature at systolic peak
  systolicRiseSlope: number;
  diastolicDecaySlope: number;
  spectralPeakStrength: number; // power at dominant freq / total power
}

export interface CalibrationParams {
  fitzpatrickType?: number;
  ambientLux?: number;
  colorTemperature?: number;
  deviceLabel?: string;
}

export interface WaveformAnalysisResult {
  correctedWaveform: number[];
  heartRate: number;
  hrv: { sdnn: number; rmssd: number };
  reliabilityScore: number;       // 0-1
  similarityScore: number;        // 0-1 vs reference template
  features: WaveformFeatures;
  calibrationApplied: boolean;
  lowReliability: boolean;
}

// ─── Reference Template ─────────────────────────────────────────────────────

/**
 * Generate a single-beat reference pulse template parameterized by HR and FPS.
 * Modelled as two Gaussian peaks: systolic + dicrotic notch component.
 */
export function generateReferenceTemplate(hr: number, fps: number): number[] {
  const clampedHR = Math.max(40, Math.min(180, hr));
  const periodSamples = Math.round((60 / clampedHR) * fps);
  if (periodSamples < 4) return [0, 1, 0.5, 0];

  const template: number[] = new Array(periodSamples);

  // Systolic peak at ~15% of cycle
  const systolicPos = 0.15;
  const systolicWidth = 0.06;

  // Dicrotic notch / secondary peak at ~45% of cycle
  const dicroticPos = 0.45;
  const dicroticWidth = 0.10;
  const dicroticAmp = 0.35; // relative to systolic

  for (let i = 0; i < periodSamples; i++) {
    const t = i / periodSamples; // 0-1 normalised position

    // Systolic component
    const s = Math.exp(-0.5 * ((t - systolicPos) / systolicWidth) ** 2);

    // Dicrotic component
    const d = dicroticAmp * Math.exp(-0.5 * ((t - dicroticPos) / dicroticWidth) ** 2);

    // Diastolic decay tail
    const decay = t > systolicPos ? 0.15 * Math.exp(-3 * (t - systolicPos)) : 0;

    template[i] = s + d + decay;
  }

  // Normalise 0-1
  let max = -Infinity, min = Infinity;
  for (const v of template) { if (v > max) max = v; if (v < min) min = v; }
  const range = max - min || 1;
  for (let i = 0; i < template.length; i++) template[i] = (template[i] - min) / range;

  return template;
}

// ─── Feature Extraction ─────────────────────────────────────────────────────

function autoCorrelationPeak(signal: number[]): number {
  const n = signal.length;
  if (n < 6) return 0;
  let mean = 0;
  for (const v of signal) mean += v;
  mean /= n;
  const centered = signal.map(v => v - mean);

  let acZero = 0;
  for (const v of centered) acZero += v * v;
  if (acZero === 0) return 0;

  // Search for first positive peak after initial zero crossing
  let bestAC = 0;
  const minLag = Math.max(2, Math.floor(n * 0.1));
  for (let lag = minLag; lag < Math.floor(n / 2); lag++) {
    let ac = 0;
    for (let i = 0; i < n - lag; i++) ac += centered[i] * centered[i + lag];
    const norm = ac / acZero;
    if (norm > bestAC) bestAC = norm;
  }
  return Math.max(0, Math.min(1, bestAC));
}

function computeSpectralPeakStrength(signal: number[], fps: number): number {
  const n = signal.length;
  if (n < 8) return 0;

  let mean = 0;
  for (const v of signal) mean += v;
  mean /= n;

  // Compute power at each DFT bin
  let totalPower = 0;
  let peakPower = 0;

  for (let k = 1; k < Math.floor(n / 2); k++) {
    const freq = (k * fps) / n;
    let re = 0, im = 0;
    for (let t = 0; t < n; t++) {
      const angle = (2 * Math.PI * k * t) / n;
      re += (signal[t] - mean) * Math.cos(angle);
      im -= (signal[t] - mean) * Math.sin(angle);
    }
    const power = re * re + im * im;
    totalPower += power;
    if (freq >= 0.7 && freq <= 4.0 && power > peakPower) {
      peakPower = power;
    }
  }

  return totalPower > 0 ? peakPower / totalPower : 0;
}

export function extractWaveformFeatures(signal: number[], fps: number): WaveformFeatures {
  const n = signal.length;
  if (n < 4) {
    return { peakToPeakAmplitude: 0, periodicity: 0, peakSharpness: 0, systolicRiseSlope: 0, diastolicDecaySlope: 0, spectralPeakStrength: 0 };
  }

  let min = Infinity, max = -Infinity, maxIdx = 0;
  for (let i = 0; i < n; i++) {
    if (signal[i] > max) { max = signal[i]; maxIdx = i; }
    if (signal[i] < min) min = signal[i];
  }

  const peakToPeakAmplitude = max - min;

  // Peak sharpness: second derivative at peak
  let peakSharpness = 0;
  if (maxIdx > 0 && maxIdx < n - 1) {
    peakSharpness = Math.abs(signal[maxIdx - 1] + signal[maxIdx + 1] - 2 * signal[maxIdx]);
  }

  // Systolic rise slope (steepest rise before peak)
  let systolicRiseSlope = 0;
  for (let i = 1; i <= maxIdx && i < n; i++) {
    const slope = (signal[i] - signal[i - 1]) * fps;
    if (slope > systolicRiseSlope) systolicRiseSlope = slope;
  }

  // Diastolic decay slope (steepest fall after peak)
  let diastolicDecaySlope = 0;
  for (let i = maxIdx + 1; i < n; i++) {
    const slope = (signal[i - 1] - signal[i]) * fps;
    if (slope > diastolicDecaySlope) diastolicDecaySlope = slope;
  }

  return {
    peakToPeakAmplitude,
    periodicity: autoCorrelationPeak(signal),
    peakSharpness,
    systolicRiseSlope,
    diastolicDecaySlope,
    spectralPeakStrength: computeSpectralPeakStrength(signal, fps),
  };
}

// ─── Pattern Matching ───────────────────────────────────────────────────────

function normalizedCrossCorrelation(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len < 4) return 0;

  let meanA = 0, meanB = 0;
  for (let i = 0; i < len; i++) { meanA += a[i]; meanB += b[i]; }
  meanA /= len; meanB /= len;

  let num = 0, denA = 0, denB = 0;
  for (let i = 0; i < len; i++) {
    const da = a[i] - meanA;
    const db = b[i] - meanB;
    num += da * db;
    denA += da * da;
    denB += db * db;
  }
  const den = Math.sqrt(denA * denB);
  return den > 0 ? num / den : 0;
}

function resampleSignal(signal: number[], targetLen: number): number[] {
  if (signal.length === targetLen) return signal;
  const out = new Array(targetLen);
  for (let i = 0; i < targetLen; i++) {
    const srcIdx = (i / (targetLen - 1)) * (signal.length - 1);
    const lo = Math.floor(srcIdx);
    const hi = Math.min(lo + 1, signal.length - 1);
    const frac = srcIdx - lo;
    out[i] = signal[lo] * (1 - frac) + signal[hi] * frac;
  }
  return out;
}

function computeSimilarity(signal: number[], template: number[], fps: number): number {
  // Segment signal into beats using zero-crossing of derivative
  const beatLen = template.length;
  if (signal.length < beatLen) {
    return normalizedCrossCorrelation(resampleSignal(signal, template.length), template);
  }

  // Slide template and take best correlations
  const numBeats = Math.floor(signal.length / beatLen);
  if (numBeats === 0) return normalizedCrossCorrelation(resampleSignal(signal, template.length), template);

  let totalSim = 0;
  let count = 0;
  for (let b = 0; b < numBeats; b++) {
    const start = b * beatLen;
    const beat = signal.slice(start, start + beatLen);
    const sim = normalizedCrossCorrelation(beat, template);
    if (sim > 0) { totalSim += sim; count++; }
  }
  return count > 0 ? totalSim / count : 0;
}

// ─── Confidence & Correction ────────────────────────────────────────────────

function similarityToConfidence(similarity: number): number {
  if (similarity >= 0.7) return 1.0;
  if (similarity >= 0.4) return 0.4 + (similarity - 0.4) * (0.6 / 0.3);
  return similarity; // 0 – 0.4 maps linearly
}

function applyAdaptiveCorrection(signal: number[], similarity: number, fps: number, hr: number): number[] {
  // Severe deviation — no correction
  if (similarity < 0.4) return signal;

  // Moderate deviation — smooth + bandpass tighten
  const smoothWindow = Math.max(3, Math.round(fps * 0.05));
  const smoothed = new Array(signal.length);
  const half = Math.floor(smoothWindow / 2);
  for (let i = 0; i < signal.length; i++) {
    let sum = 0, cnt = 0;
    for (let j = -half; j <= half; j++) {
      const idx = i + j;
      if (idx >= 0 && idx < signal.length) { sum += signal[idx]; cnt++; }
    }
    smoothed[i] = sum / cnt;
  }

  // Reinforce dominant frequency via simple single-pole emphasis
  const targetFreq = hr / 60;
  const alpha = (2 * Math.PI * targetFreq) / (fps + 2 * Math.PI * targetFreq);
  const reinforced = new Array(signal.length);
  reinforced[0] = smoothed[0];
  for (let i = 1; i < signal.length; i++) {
    reinforced[i] = alpha * smoothed[i] + (1 - alpha) * reinforced[i - 1];
  }

  // Blend: stronger correction for lower similarity
  const blendWeight = 1 - (similarity - 0.4) / 0.3; // 1 at 0.4, 0 at 0.7
  return signal.map((v, i) => v * (1 - blendWeight * 0.5) + reinforced[i] * blendWeight * 0.5);
}

// ─── Dominant Frequency Detection ───────────────────────────────────────────

function detectDominantFrequency(signal: number[], fps: number): number {
  const n = signal.length;
  if (n < 8) return 1.2;

  let mean = 0;
  for (const v of signal) mean += v;
  mean /= n;

  let peakPower = 0, peakFreq = 1.2;
  for (let k = 1; k < Math.floor(n / 2); k++) {
    const freq = (k * fps) / n;
    if (freq < 0.7 || freq > 3.5) continue;
    let re = 0, im = 0;
    for (let t = 0; t < n; t++) {
      const angle = (2 * Math.PI * k * t) / n;
      re += (signal[t] - mean) * Math.cos(angle);
      im -= (signal[t] - mean) * Math.sin(angle);
    }
    const power = re * re + im * im;
    if (power > peakPower) { peakPower = power; peakFreq = freq; }
  }
  return peakFreq;
}

// ─── HRV Computation ────────────────────────────────────────────────────────

function computeHRV(signal: number[], fps: number): { sdnn: number; rmssd: number } {
  // Simple peak detection for IBI
  const n = signal.length;
  if (n < 10) return { sdnn: 0, rmssd: 0 };

  const peaks: number[] = [];
  for (let i = 2; i < n - 2; i++) {
    if (signal[i] > signal[i - 1] && signal[i] > signal[i + 1] &&
        signal[i] > signal[i - 2] && signal[i] > signal[i + 2]) {
      peaks.push(i);
    }
  }

  if (peaks.length < 3) return { sdnn: 0, rmssd: 0 };

  const ibis: number[] = [];
  for (let i = 1; i < peaks.length; i++) {
    const ibi = ((peaks[i] - peaks[i - 1]) / fps) * 1000; // ms
    if (ibi > 300 && ibi < 2000) ibis.push(ibi);
  }

  if (ibis.length < 2) return { sdnn: 0, rmssd: 0 };

  let mean = 0;
  for (const v of ibis) mean += v;
  mean /= ibis.length;

  let sdnnSum = 0;
  for (const v of ibis) sdnnSum += (v - mean) ** 2;
  const sdnn = Math.sqrt(sdnnSum / ibis.length);

  let rmssdSum = 0;
  for (let i = 1; i < ibis.length; i++) rmssdSum += (ibis[i] - ibis[i - 1]) ** 2;
  const rmssd = Math.sqrt(rmssdSum / (ibis.length - 1));

  return { sdnn: Math.round(sdnn * 10) / 10, rmssd: Math.round(rmssd * 10) / 10 };
}

// ─── Population Calibration ─────────────────────────────────────────────────

const FITZPATRICK_AMPLITUDE_SCALE: Record<number, number> = {
  1: 1.00, 2: 1.03, 3: 1.08, 4: 1.15, 5: 1.22, 6: 1.30,
};

function applyPopulationCalibration(signal: number[], params?: CalibrationParams): { calibrated: number[]; applied: boolean } {
  if (!params) return { calibrated: signal, applied: false };

  let scale = 1.0;

  // Fitzpatrick amplitude compensation
  if (params.fitzpatrickType) {
    scale *= FITZPATRICK_AMPLITUDE_SCALE[params.fitzpatrickType] ?? 1.0;
  }

  // Lighting compensation
  if (params.ambientLux !== undefined) {
    const luxRef = 400;
    const luxDev = (params.ambientLux - luxRef) / luxRef;
    scale *= 1 + luxDev * 0.08;
  }

  if (Math.abs(scale - 1.0) < 0.005) return { calibrated: signal, applied: false };

  // Apply scale to AC component only
  let dc = 0;
  for (const v of signal) dc += v;
  dc /= signal.length;

  const calibrated = signal.map(v => dc + (v - dc) * scale);
  return { calibrated, applied: true };
}

// ─── Main Class ─────────────────────────────────────────────────────────────

export class PhysiologicalWaveformModel {
  private calibrationHistory: Array<{ similarity: number; hr: number; timestamp: number }> = [];
  private readonly MAX_HISTORY = 20;

  /**
   * Full analysis pipeline: extract features, match against reference,
   * apply confidence weighting, adaptive correction, and population calibration.
   */
  analyze(
    pulseSignal: number[],
    fps: number,
    calibrationParams?: CalibrationParams
  ): WaveformAnalysisResult {
    if (pulseSignal.length < 8) {
      return this.emptyResult(pulseSignal);
    }

    // Population calibration (Step 6)
    const { calibrated, applied: calibrationApplied } = applyPopulationCalibration(pulseSignal, calibrationParams);

    // Detect dominant frequency → HR
    const domFreq = detectDominantFrequency(calibrated, fps);
    const heartRate = Math.round(domFreq * 60);

    // Generate reference template (Step 1)
    const template = generateReferenceTemplate(heartRate, fps);

    // Feature extraction (Step 2)
    const features = extractWaveformFeatures(calibrated, fps);

    // Pattern matching (Step 3)
    const similarityScore = Math.max(0, computeSimilarity(calibrated, template, fps));

    // Confidence weighting (Step 4)
    const reliabilityScore = similarityToConfidence(similarityScore);
    const lowReliability = similarityScore < 0.4;

    // Adaptive correction (Step 5)
    const correctedWaveform = applyAdaptiveCorrection(calibrated, similarityScore, fps, heartRate);

    // HRV (Step 7)
    const hrv = computeHRV(correctedWaveform, fps);

    // Update calibration history
    this.calibrationHistory.push({ similarity: similarityScore, hr: heartRate, timestamp: Date.now() });
    if (this.calibrationHistory.length > this.MAX_HISTORY) this.calibrationHistory.shift();

    console.log('🫀 Waveform Model Analysis:', {
      hr: heartRate,
      similarity: similarityScore.toFixed(3),
      reliability: reliabilityScore.toFixed(3),
      lowReliability,
      calibrated: calibrationApplied,
      periodicity: features.periodicity.toFixed(3),
    });

    return {
      correctedWaveform,
      heartRate,
      hrv,
      reliabilityScore,
      similarityScore,
      features,
      calibrationApplied,
      lowReliability,
    };
  }

  /** Recent analysis history for trend tracking */
  getCalibrationHistory() {
    return [...this.calibrationHistory];
  }

  reset() {
    this.calibrationHistory = [];
  }

  private emptyResult(signal: number[]): WaveformAnalysisResult {
    return {
      correctedWaveform: signal,
      heartRate: 0,
      hrv: { sdnn: 0, rmssd: 0 },
      reliabilityScore: 0,
      similarityScore: 0,
      features: { peakToPeakAmplitude: 0, periodicity: 0, peakSharpness: 0, systolicRiseSlope: 0, diastolicDecaySlope: 0, spectralPeakStrength: 0 },
      calibrationApplied: false,
      lowReliability: true,
    };
  }
}
