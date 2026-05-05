/**
 * Layer 2: rPPG Quality Metrics
 * VPQ, LQI, SNR Computation Engine
 * Implements Tickets 2.1-2.4
 */

/**
 * Video Pulse Quality (VPQ) - Range 0-1
 * Composite metric combining SNR, motion stability, and pulse strength
 */
export interface VPQResult {
  vpq: number; // 0-1 scale
  shouldRescan: boolean; // true if < 0.35
  components: {
    snr: number;
    motionStability: number;
    pulseStrength: number;
  };
}

/**
 * Lighting Quality Index (LQI) - Per-frame metric
 * Evaluates illumination quality and detects clipping
 */
export interface LQIResult {
  lqi: number; // 0-1 scale
  perFrameScores: number[];
  clippingDetected: boolean;
  components: {
    brightness: number;
    uniformity: number;
    colorTemperature: number;
    overexposureRatio: number;
    underexposureRatio: number;
  };
}

/**
 * Signal-to-Noise Ratio (SNR) - FFT-based
 * Peak prominence in frequency domain
 */
export interface SNRResult {
  snr: number; // dB scale
  peakFrequency: number; // Hz
  peakProminence: number;
  noiseFloor: number;
  isAcceptable: boolean; // true if SNR > 3 dB
}

/**
 * Confidence thresholds for formula adjustment
 */
export interface ConfidenceThresholds {
  vpq: { min: number; optimal: number };
  lqi: { min: number; optimal: number };
  snr: { min: number; optimal: number };
}

export const DEFAULT_THRESHOLDS: ConfidenceThresholds = {
  vpq: { min: 0.35, optimal: 0.70 },
  lqi: { min: 0.40, optimal: 0.75 },
  snr: { min: 3.0, optimal: 10.0 } // dB
};

/**
 * Ticket 2.1: Compute VPQ (Video Pulse Quality)
 * Trigger rescan if < 0.35
 */
export const computeVPQ = (
  rppgWaveform: number[],
  motionJitter: number,
  fps: number = 30
): VPQResult => {
  if (rppgWaveform.length === 0) {
    return {
      vpq: 0,
      shouldRescan: true,
      components: { snr: 0, motionStability: 0, pulseStrength: 0 }
    };
  }

  // Component 1: SNR from waveform
  const snr = calculateTimeDomainSNR(rppgWaveform);
  const snrScore = Math.min(1.0, snr / 10.0); // Normalize to 0-1

  // Component 2: Motion stability (inverse of jitter)
  const motionStability = Math.max(0, 1.0 - motionJitter);

  // Component 3: Pulse strength (peak-to-peak amplitude)
  const pulseStrength = calculatePulseStrength(rppgWaveform);

  // Weighted VPQ: 40% SNR, 30% Motion, 30% Pulse
  const vpq = 0.4 * snrScore + 0.3 * motionStability + 0.3 * pulseStrength;

  return {
    vpq,
    shouldRescan: vpq < DEFAULT_THRESHOLDS.vpq.min,
    components: { snr: snrScore, motionStability, pulseStrength }
  };
};

/**
 * Ticket 2.2: Compute LQI (Lighting Quality Index)
 * Per-frame lighting quality with clipping detection
 */
export const computeLQI = (
  videoFrames: ImageData[],
  targetLux: number = 400 // Reference neutral lighting
): LQIResult => {
  if (videoFrames.length === 0) {
    return {
      lqi: 0,
      perFrameScores: [],
      clippingDetected: false,
      components: {
        brightness: 0,
        uniformity: 0,
        colorTemperature: 0,
        overexposureRatio: 0,
        underexposureRatio: 0
      }
    };
  }

  const perFrameScores: number[] = [];
  let totalOverexposure = 0;
  let totalUnderexposure = 0;
  let totalBrightness = 0;
  let totalUniformity = 0;
  let totalColorTemp = 0;

  for (const frame of videoFrames) {
    const frameMetrics = analyzeFrameLighting(frame);
    
    // Per-frame LQI score
    const frameLQI = 
      0.3 * frameMetrics.brightnessScore +
      0.25 * frameMetrics.uniformityScore +
      0.25 * frameMetrics.colorTempScore +
      0.2 * (1.0 - frameMetrics.clippingScore);
    
    perFrameScores.push(frameLQI);
    
    totalBrightness += frameMetrics.brightnessScore;
    totalUniformity += frameMetrics.uniformityScore;
    totalColorTemp += frameMetrics.colorTempScore;
    totalOverexposure += frameMetrics.overexposureRatio;
    totalUnderexposure += frameMetrics.underexposureRatio;
  }

  const n = videoFrames.length;
  const avgLQI = perFrameScores.reduce((a, b) => a + b, 0) / n;
  const avgOverexposure = totalOverexposure / n;
  const avgUnderexposure = totalUnderexposure / n;
  
  // Clipping detected if >5% pixels are clipped
  const clippingDetected = avgOverexposure > 0.05 || avgUnderexposure > 0.05;

  return {
    lqi: avgLQI,
    perFrameScores,
    clippingDetected,
    components: {
      brightness: totalBrightness / n,
      uniformity: totalUniformity / n,
      colorTemperature: totalColorTemp / n,
      overexposureRatio: avgOverexposure,
      underexposureRatio: avgUnderexposure
    }
  };
};

/**
 * Ticket 2.3: Compute SNR (Signal-to-Noise Ratio)
 * FFT peak prominence method
 */
export const computeSNR = (
  rppgWaveform: number[],
  fps: number = 30
): SNRResult => {
  if (rppgWaveform.length < 64) {
    return {
      snr: 0,
      peakFrequency: 0,
      peakProminence: 0,
      noiseFloor: 0,
      isAcceptable: false
    };
  }

  // Perform FFT (simplified - in production use proper FFT library)
  const fftResult = performSimplifiedFFT(rppgWaveform, fps);
  
  // Find peak in heart rate range (0.5-4 Hz = 30-240 BPM)
  const hrRange = { min: 0.5, max: 4.0 };
  const peak = findPeakInRange(fftResult.magnitudes, fftResult.frequencies, hrRange);
  
  // Calculate noise floor (median of magnitudes outside peak)
  const noiseFloor = calculateNoiseFloor(fftResult.magnitudes, peak.index);
  
  // SNR in dB = 20 * log10(peak / noise)
  const snr = peak.magnitude > 0 && noiseFloor > 0
    ? 20 * Math.log10(peak.magnitude / noiseFloor)
    : 0;

  return {
    snr,
    peakFrequency: peak.frequency,
    peakProminence: peak.magnitude / noiseFloor,
    noiseFloor,
    isAcceptable: snr >= DEFAULT_THRESHOLDS.snr.min
  };
};

/**
 * Ticket 2.4: Confidence-based formula adjustment
 * Returns confidence multiplier for biomarker formulas
 */
export const getFormulaConfidence = (
  vpq: VPQResult,
  lqi: LQIResult,
  snr: SNRResult
): {
  confidence: number; // 0-1 scale
  shouldApplyFormula: boolean;
  adjustmentFactors: {
    vpqFactor: number;
    lqiFactor: number;
    snrFactor: number;
  };
} => {
  // Normalize each metric to 0-1 confidence
  const vpqConfidence = Math.min(1.0, vpq.vpq / DEFAULT_THRESHOLDS.vpq.optimal);
  const lqiConfidence = Math.min(1.0, lqi.lqi / DEFAULT_THRESHOLDS.lqi.optimal);
  const snrConfidence = Math.min(1.0, snr.snr / DEFAULT_THRESHOLDS.snr.optimal);

  // Weighted confidence: 40% VPQ, 35% LQI, 25% SNR
  const overallConfidence = 
    0.40 * vpqConfidence +
    0.35 * lqiConfidence +
    0.25 * snrConfidence;

  // Only apply formulas if all metrics meet minimum thresholds
  const shouldApplyFormula = 
    !vpq.shouldRescan &&
    lqi.lqi >= DEFAULT_THRESHOLDS.lqi.min &&
    snr.isAcceptable;

  return {
    confidence: overallConfidence,
    shouldApplyFormula,
    adjustmentFactors: {
      vpqFactor: vpqConfidence,
      lqiFactor: lqiConfidence,
      snrFactor: snrConfidence
    }
  };
};

// Helper functions

import { calculateUnifiedSNR, getSNRRatio } from './unifiedSnrCalculator';

const calculateTimeDomainSNR = (waveform: number[]): number => {
  // Use unified SNR calculator for consistent results across all modules
  return getSNRRatio(waveform);
};

const calculatePulseStrength = (waveform: number[]): number => {
  if (waveform.length === 0) return 0;
  
  const max = Math.max(...waveform);
  const min = Math.min(...waveform);
  const peakToPeak = max - min;
  const mean = waveform.reduce((a, b) => a + b, 0) / waveform.length;
  
  // Normalize by mean to get relative strength
  return mean > 0 ? Math.min(1.0, peakToPeak / mean) : 0;
};

interface FrameLightingMetrics {
  brightnessScore: number;
  uniformityScore: number;
  colorTempScore: number;
  clippingScore: number;
  overexposureRatio: number;
  underexposureRatio: number;
}

const analyzeFrameLighting = (frame: ImageData): FrameLightingMetrics => {
  const { data } = frame;
  const pixelCount = data.length / 4;
  
  let sumBrightness = 0;
  let overexposed = 0;
  let underexposed = 0;
  const brightnesses: number[] = [];
  
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    
    // Luminance
    const Y = 0.299 * r + 0.587 * g + 0.114 * b;
    brightnesses.push(Y);
    sumBrightness += Y;
    
    // Clipping detection
    if (r > 250 && g > 250 && b > 250) overexposed++;
    if (r < 5 && g < 5 && b < 5) underexposed++;
  }
  
  const avgBrightness = sumBrightness / pixelCount;
  
  // Brightness score: optimal range 80-180
  const brightnessScore = 1.0 - Math.min(1.0, Math.abs(avgBrightness - 130) / 130);
  
  // Uniformity: low std dev is better
  const variance = brightnesses.reduce((sum, b) => sum + Math.pow(b - avgBrightness, 2), 0) / pixelCount;
  const stdDev = Math.sqrt(variance);
  const uniformityScore = Math.max(0, 1.0 - stdDev / 100);
  
  // Color temperature score (simplified - check R/B ratio)
  let sumR = 0, sumB = 0;
  for (let i = 0; i < data.length; i += 4) {
    sumR += data[i];
    sumB += data[i + 2];
  }
  const rbRatio = sumR / (sumB + 1);
  // Optimal R/B ratio around 1.2-1.5 (warm white)
  const colorTempScore = 1.0 - Math.min(1.0, Math.abs(rbRatio - 1.35) / 1.35);
  
  // Clipping score
  const overexposureRatio = overexposed / pixelCount;
  const underexposureRatio = underexposed / pixelCount;
  const clippingScore = overexposureRatio + underexposureRatio;
  
  return {
    brightnessScore,
    uniformityScore,
    colorTempScore,
    clippingScore,
    overexposureRatio,
    underexposureRatio
  };
};

interface FFTResult {
  magnitudes: number[];
  frequencies: number[];
}

const performSimplifiedFFT = (signal: number[], fps: number): FFTResult => {
  // Simplified FFT - in production, use a proper FFT library like fft.js
  const N = signal.length;
  const magnitudes: number[] = [];
  const frequencies: number[] = [];
  
  // Generate frequency bins
  for (let k = 0; k < N / 2; k++) {
    const freq = (k * fps) / N;
    frequencies.push(freq);
    
    // DFT calculation (simplified)
    let real = 0, imag = 0;
    for (let n = 0; n < N; n++) {
      const angle = (2 * Math.PI * k * n) / N;
      real += signal[n] * Math.cos(angle);
      imag += signal[n] * Math.sin(angle);
    }
    
    const magnitude = Math.sqrt(real * real + imag * imag) / N;
    magnitudes.push(magnitude);
  }
  
  return { magnitudes, frequencies };
};

interface Peak {
  magnitude: number;
  frequency: number;
  index: number;
}

const findPeakInRange = (
  magnitudes: number[],
  frequencies: number[],
  range: { min: number; max: number }
): Peak => {
  let maxMag = 0;
  let maxFreq = 0;
  let maxIndex = 0;
  
  for (let i = 0; i < frequencies.length; i++) {
    if (frequencies[i] >= range.min && frequencies[i] <= range.max) {
      if (magnitudes[i] > maxMag) {
        maxMag = magnitudes[i];
        maxFreq = frequencies[i];
        maxIndex = i;
      }
    }
  }
  
  return { magnitude: maxMag, frequency: maxFreq, index: maxIndex };
};

const calculateNoiseFloor = (magnitudes: number[], peakIndex: number): number => {
  // Calculate noise floor as median of magnitudes excluding peak region
  const noiseWindow = 5; // Exclude ±5 bins around peak
  const noiseMagnitudes: number[] = [];
  
  for (let i = 0; i < magnitudes.length; i++) {
    if (Math.abs(i - peakIndex) > noiseWindow) {
      noiseMagnitudes.push(magnitudes[i]);
    }
  }
  
  if (noiseMagnitudes.length === 0) return 0;
  
  // Median
  noiseMagnitudes.sort((a, b) => a - b);
  const mid = Math.floor(noiseMagnitudes.length / 2);
  return noiseMagnitudes[mid];
};
