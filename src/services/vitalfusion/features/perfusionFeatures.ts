/**
 * Stage 1A: Perfusion Dynamics Feature Block
 * Physiology-grounded beat-to-beat analysis
 */

import { PerfusionFeatureVector } from './types';

// Physiological bounds for perfusion metrics
const PERFUSION_BOUNDS = {
  beatToBeatSlope: { min: -2.0, max: 2.0 },
  amplitudeCV: { min: 0.01, max: 0.5 },
  asymmetryRatio: { min: 0.3, max: 3.0 },
  lowFreqDrift: { min: 0.0, max: 0.5 },
};

/**
 * Extract perfusion dynamics from rPPG waveform
 * Computes per temporal window with physiological enforcement
 */
export function extractPerfusionFeatures(
  waveform: number[],
  sampleRate: number = 30
): PerfusionFeatureVector {
  if (!waveform || waveform.length < sampleRate * 2) {
    return createEmptyPerfusionVector();
  }

  // Detect beats using peak detection
  const beats = detectBeats(waveform, sampleRate);
  
  if (beats.length < 3) {
    return createEmptyPerfusionVector();
  }

  // Beat-to-beat perfusion slope
  const beatToBeatSlope = computeBeatToBeatSlope(waveform, beats);
  
  // Perfusion variability index (CV of pulse amplitude)
  const amplitudes = extractPulseAmplitudes(waveform, beats);
  const perfusionVariabilityIndex = coefficientOfVariation(amplitudes);
  
  // Pulse rise-to-decay asymmetry ratio
  const pulseRiseDecayAsymmetry = computeRiseDecayAsymmetry(waveform, beats);
  
  // Low-frequency perfusion drift (0.04-0.15 Hz)
  const lowFrequencyDrift = computeLowFrequencyDrift(waveform, sampleRate);
  
  // Aggregate using median and IQR
  const medianAmplitude = median(amplitudes);
  const iqrAmplitude = interquartileRange(amplitudes);

  // Enforce physiological bounds
  const physiologicalBoundsValid = validatePhysiologicalBounds({
    beatToBeatSlope,
    perfusionVariabilityIndex,
    pulseRiseDecayAsymmetry,
    lowFrequencyDrift,
  });

  return {
    beatToBeatSlope: clamp(beatToBeatSlope, PERFUSION_BOUNDS.beatToBeatSlope.min, PERFUSION_BOUNDS.beatToBeatSlope.max),
    perfusionVariabilityIndex: clamp(perfusionVariabilityIndex, PERFUSION_BOUNDS.amplitudeCV.min, PERFUSION_BOUNDS.amplitudeCV.max),
    pulseRiseDecayAsymmetry: clamp(pulseRiseDecayAsymmetry, PERFUSION_BOUNDS.asymmetryRatio.min, PERFUSION_BOUNDS.asymmetryRatio.max),
    lowFrequencyDrift: clamp(lowFrequencyDrift, PERFUSION_BOUNDS.lowFreqDrift.min, PERFUSION_BOUNDS.lowFreqDrift.max),
    medianAmplitude,
    iqrAmplitude,
    physiologicalBoundsValid,
    timestamp: new Date().toISOString(),
  };
}

function detectBeats(waveform: number[], sampleRate: number): number[] {
  const peaks: number[] = [];
  const minPeakDistance = Math.floor(sampleRate * 0.4); // Min 0.4s between beats (150 BPM max)
  
  // Simple derivative-based peak detection
  for (let i = 2; i < waveform.length - 2; i++) {
    const prev2 = waveform[i - 2];
    const prev = waveform[i - 1];
    const curr = waveform[i];
    const next = waveform[i + 1];
    const next2 = waveform[i + 2];
    
    // Local maximum with sufficient prominence
    if (curr > prev && curr > next && curr > prev2 && curr > next2) {
      // Check distance from last peak
      if (peaks.length === 0 || (i - peaks[peaks.length - 1]) >= minPeakDistance) {
        peaks.push(i);
      }
    }
  }
  
  return peaks;
}

function computeBeatToBeatSlope(waveform: number[], beats: number[]): number {
  if (beats.length < 3) return 0;
  
  const slopes: number[] = [];
  for (let i = 1; i < beats.length; i++) {
    const ampDiff = waveform[beats[i]] - waveform[beats[i - 1]];
    const timeDiff = beats[i] - beats[i - 1];
    slopes.push(timeDiff > 0 ? ampDiff / timeDiff : 0);
  }
  
  return median(slopes);
}

function extractPulseAmplitudes(waveform: number[], beats: number[]): number[] {
  const amplitudes: number[] = [];
  
  for (let i = 0; i < beats.length; i++) {
    const peakIdx = beats[i];
    
    // Find local minimum before peak
    let minBefore = waveform[peakIdx];
    const searchStart = i > 0 ? beats[i - 1] : Math.max(0, peakIdx - 30);
    for (let j = peakIdx - 1; j >= searchStart; j--) {
      if (waveform[j] < minBefore) minBefore = waveform[j];
    }
    
    // Find local minimum after peak
    let minAfter = waveform[peakIdx];
    const searchEnd = i < beats.length - 1 ? beats[i + 1] : Math.min(waveform.length - 1, peakIdx + 30);
    for (let j = peakIdx + 1; j <= searchEnd; j++) {
      if (waveform[j] < minAfter) minAfter = waveform[j];
    }
    
    const baseline = (minBefore + minAfter) / 2;
    amplitudes.push(waveform[peakIdx] - baseline);
  }
  
  return amplitudes;
}

function computeRiseDecayAsymmetry(waveform: number[], beats: number[]): number {
  const asymmetries: number[] = [];
  
  for (let i = 0; i < beats.length; i++) {
    const peakIdx = beats[i];
    
    // Rise time: find start of upstroke
    let riseStart = peakIdx;
    const searchBackLimit = i > 0 ? beats[i - 1] : Math.max(0, peakIdx - 30);
    for (let j = peakIdx - 1; j >= searchBackLimit; j--) {
      if (waveform[j] < waveform[j + 1]) {
        riseStart = j;
      } else {
        break;
      }
    }
    
    // Decay time: find end of downstroke
    let decayEnd = peakIdx;
    const searchForwardLimit = i < beats.length - 1 ? beats[i + 1] : Math.min(waveform.length - 1, peakIdx + 30);
    for (let j = peakIdx + 1; j <= searchForwardLimit; j++) {
      if (waveform[j] < waveform[j - 1]) {
        decayEnd = j;
      } else {
        break;
      }
    }
    
    const riseTime = peakIdx - riseStart;
    const decayTime = decayEnd - peakIdx;
    
    if (decayTime > 0 && riseTime > 0) {
      asymmetries.push(riseTime / decayTime);
    }
  }
  
  return asymmetries.length > 0 ? median(asymmetries) : 1.0;
}

function computeLowFrequencyDrift(waveform: number[], sampleRate: number): number {
  // Bandpass filter for 0.04-0.15 Hz
  const nyquist = sampleRate / 2;
  const lowCutoff = 0.04 / nyquist;
  const highCutoff = 0.15 / nyquist;
  
  // Simple moving average filter approximation
  const windowSize = Math.floor(sampleRate / 0.1); // ~10 second window
  
  if (waveform.length < windowSize) {
    return 0;
  }
  
  // Compute variance in low-frequency band
  const smoothed: number[] = [];
  for (let i = windowSize; i < waveform.length; i++) {
    const window = waveform.slice(i - windowSize, i);
    smoothed.push(window.reduce((a, b) => a + b, 0) / windowSize);
  }
  
  if (smoothed.length === 0) return 0;
  
  const mean = smoothed.reduce((a, b) => a + b, 0) / smoothed.length;
  const variance = smoothed.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / smoothed.length;
  
  return Math.sqrt(variance);
}

function validatePhysiologicalBounds(metrics: {
  beatToBeatSlope: number;
  perfusionVariabilityIndex: number;
  pulseRiseDecayAsymmetry: number;
  lowFrequencyDrift: number;
}): boolean {
  return (
    metrics.beatToBeatSlope >= PERFUSION_BOUNDS.beatToBeatSlope.min &&
    metrics.beatToBeatSlope <= PERFUSION_BOUNDS.beatToBeatSlope.max &&
    metrics.perfusionVariabilityIndex >= PERFUSION_BOUNDS.amplitudeCV.min &&
    metrics.perfusionVariabilityIndex <= PERFUSION_BOUNDS.amplitudeCV.max &&
    metrics.pulseRiseDecayAsymmetry >= PERFUSION_BOUNDS.asymmetryRatio.min &&
    metrics.pulseRiseDecayAsymmetry <= PERFUSION_BOUNDS.asymmetryRatio.max &&
    metrics.lowFrequencyDrift >= PERFUSION_BOUNDS.lowFreqDrift.min &&
    metrics.lowFrequencyDrift <= PERFUSION_BOUNDS.lowFreqDrift.max
  );
}

function createEmptyPerfusionVector(): PerfusionFeatureVector {
  return {
    beatToBeatSlope: 0,
    perfusionVariabilityIndex: 0,
    pulseRiseDecayAsymmetry: 1.0,
    lowFrequencyDrift: 0,
    medianAmplitude: 0,
    iqrAmplitude: 0,
    physiologicalBoundsValid: false,
    timestamp: new Date().toISOString(),
  };
}

// Utility functions
function coefficientOfVariation(values: number[]): number {
  if (values.length === 0) return 0;
  const mean = values.reduce((a, b) => a + b, 0) / values.length;
  if (mean === 0) return 0;
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  return Math.sqrt(variance) / Math.abs(mean);
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

function interquartileRange(values: number[]): number {
  if (values.length < 4) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  return q3 - q1;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
