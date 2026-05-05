/**
 * Stage 1C: Temporal Stability Features
 * Window-to-window coherence, beat morphology similarity, cross-channel agreement
 */

import { TemporalStabilityFeatures } from './types';

const WINDOW_SIZE_SECONDS = 3;
const MORPHOLOGY_THRESHOLD = 0.7; // Similarity threshold for valid morphology

/**
 * Extract temporal stability features from multi-channel signals
 */
export function extractTemporalStabilityFeatures(
  rppgWaveform: number[],
  rgbChannels: { r: number[]; g: number[]; b: number[] },
  sampleRate: number = 30
): TemporalStabilityFeatures {
  const windowSize = WINDOW_SIZE_SECONDS * sampleRate;
  
  if (!rppgWaveform || rppgWaveform.length < windowSize * 2) {
    return createEmptyTemporalStability();
  }

  // Window-to-window coherence
  const windowCoherence = computeWindowCoherence(rppgWaveform, windowSize);
  
  // Beat morphology similarity index
  const beatMorphologySimilarity = computeBeatMorphologySimilarity(rppgWaveform, sampleRate);
  
  // Cross-channel (RGB) agreement score
  const crossChannelAgreement = computeCrossChannelAgreement(rgbChannels, sampleRate);
  
  // Morphology shift penalty (penalize sudden changes)
  const morphologyShiftPenalty = computeMorphologyShiftPenalty(rppgWaveform, sampleRate);
  
  // Compute noise suppression modifier
  const noiseSuppressionModifier = computeNoiseSuppressionModifier(
    windowCoherence,
    beatMorphologySimilarity,
    crossChannelAgreement,
    morphologyShiftPenalty
  );

  return {
    windowCoherence,
    beatMorphologySimilarity,
    crossChannelAgreement,
    morphologyShiftPenalty,
    noiseSuppressionModifier,
  };
}

function computeWindowCoherence(waveform: number[], windowSize: number): number {
  const numWindows = Math.floor(waveform.length / windowSize);
  if (numWindows < 2) return 0;
  
  const coherences: number[] = [];
  
  for (let i = 0; i < numWindows - 1; i++) {
    const window1 = waveform.slice(i * windowSize, (i + 1) * windowSize);
    const window2 = waveform.slice((i + 1) * windowSize, (i + 2) * windowSize);
    
    // Compute correlation between consecutive windows
    const correlation = computeCorrelation(window1, window2);
    coherences.push(Math.abs(correlation));
  }
  
  return coherences.reduce((a, b) => a + b, 0) / coherences.length;
}

function computeBeatMorphologySimilarity(waveform: number[], sampleRate: number): number {
  // Detect beats
  const beats = detectPeaks(waveform, sampleRate);
  
  if (beats.length < 3) return 0;
  
  // Extract beat templates
  const templates = extractBeatTemplates(waveform, beats, sampleRate);
  
  if (templates.length < 2) return 0;
  
  // Compute average template
  const avgTemplate = computeAverageTemplate(templates);
  
  // Compute similarity of each beat to average
  const similarities: number[] = [];
  for (const template of templates) {
    const similarity = computeTemplateSimilarity(template, avgTemplate);
    similarities.push(similarity);
  }
  
  return similarities.reduce((a, b) => a + b, 0) / similarities.length;
}

function computeCrossChannelAgreement(
  channels: { r: number[]; g: number[]; b: number[] },
  sampleRate: number
): number {
  const { r, g, b } = channels;
  const minLength = Math.min(r.length, g.length, b.length);
  
  if (minLength < sampleRate * 2) return 0;
  
  // Normalize channels
  const rNorm = normalizeSignal(r.slice(0, minLength));
  const gNorm = normalizeSignal(g.slice(0, minLength));
  const bNorm = normalizeSignal(b.slice(0, minLength));
  
  // Compute pairwise correlations
  const rgCorr = Math.abs(computeCorrelation(rNorm, gNorm));
  const gbCorr = Math.abs(computeCorrelation(gNorm, bNorm));
  const rbCorr = Math.abs(computeCorrelation(rNorm, bNorm));
  
  // For PPG, we expect G channel to anti-correlate with R and B
  // A high agreement means channels show consistent PPG patterns
  return (rgCorr + gbCorr + rbCorr) / 3;
}

function computeMorphologyShiftPenalty(waveform: number[], sampleRate: number): number {
  const windowSize = Math.floor(sampleRate * 2); // 2-second windows
  const numWindows = Math.floor(waveform.length / windowSize);
  
  if (numWindows < 2) return 0;
  
  const shifts: number[] = [];
  
  for (let i = 0; i < numWindows - 1; i++) {
    const window1 = waveform.slice(i * windowSize, (i + 1) * windowSize);
    const window2 = waveform.slice((i + 1) * windowSize, (i + 2) * windowSize);
    
    // Compute morphology difference
    const stats1 = computeWindowStats(window1);
    const stats2 = computeWindowStats(window2);
    
    const shift = Math.abs(stats1.skewness - stats2.skewness) +
                  Math.abs(stats1.kurtosis - stats2.kurtosis) +
                  Math.abs(stats1.peakRatio - stats2.peakRatio);
    
    shifts.push(shift);
  }
  
  // High shifts = high penalty (0-1 scale, inverted)
  const avgShift = shifts.reduce((a, b) => a + b, 0) / shifts.length;
  return Math.min(1, avgShift / 5); // Normalize to 0-1
}

function computeNoiseSuppressionModifier(
  coherence: number,
  morphology: number,
  channelAgreement: number,
  shiftPenalty: number
): number {
  // Higher coherence, morphology, and agreement = better signal quality
  // Lower shift penalty = better signal quality
  const qualityScore = (coherence * 0.3 + morphology * 0.3 + channelAgreement * 0.2 + (1 - shiftPenalty) * 0.2);
  
  // Convert to noise suppression modifier (0.5 - 1.0 range)
  return 0.5 + qualityScore * 0.5;
}

// Helper functions
function detectPeaks(waveform: number[], sampleRate: number): number[] {
  const peaks: number[] = [];
  const minPeakDistance = Math.floor(sampleRate * 0.4);
  
  for (let i = 2; i < waveform.length - 2; i++) {
    if (waveform[i] > waveform[i - 1] && waveform[i] > waveform[i + 1] &&
        waveform[i] > waveform[i - 2] && waveform[i] > waveform[i + 2]) {
      if (peaks.length === 0 || (i - peaks[peaks.length - 1]) >= minPeakDistance) {
        peaks.push(i);
      }
    }
  }
  
  return peaks;
}

function extractBeatTemplates(waveform: number[], peaks: number[], sampleRate: number): number[][] {
  const templateSize = Math.floor(sampleRate * 0.8); // 0.8 second template
  const halfTemplate = Math.floor(templateSize / 2);
  const templates: number[][] = [];
  
  for (const peak of peaks) {
    if (peak >= halfTemplate && peak + halfTemplate < waveform.length) {
      const template = waveform.slice(peak - halfTemplate, peak + halfTemplate);
      templates.push(normalizeSignal(template));
    }
  }
  
  return templates;
}

function computeAverageTemplate(templates: number[][]): number[] {
  if (templates.length === 0) return [];
  
  const avgTemplate: number[] = new Array(templates[0].length).fill(0);
  
  for (const template of templates) {
    for (let i = 0; i < template.length; i++) {
      avgTemplate[i] += template[i];
    }
  }
  
  return avgTemplate.map(v => v / templates.length);
}

function computeTemplateSimilarity(template: number[], reference: number[]): number {
  if (template.length !== reference.length || template.length === 0) return 0;
  return Math.abs(computeCorrelation(template, reference));
}

function computeCorrelation(x: number[], y: number[]): number {
  const n = x.length;
  if (n === 0) return 0;
  
  const meanX = x.reduce((a, b) => a + b, 0) / n;
  const meanY = y.reduce((a, b) => a + b, 0) / n;
  
  let numerator = 0;
  let denomX = 0;
  let denomY = 0;
  
  for (let i = 0; i < n; i++) {
    const dx = x[i] - meanX;
    const dy = y[i] - meanY;
    numerator += dx * dy;
    denomX += dx * dx;
    denomY += dy * dy;
  }
  
  const denom = Math.sqrt(denomX * denomY);
  return denom > 0 ? numerator / denom : 0;
}

function normalizeSignal(signal: number[]): number[] {
  const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
  const variance = signal.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / signal.length;
  const std = Math.sqrt(variance);
  
  if (std === 0) return signal.map(() => 0);
  return signal.map(v => (v - mean) / std);
}

function computeWindowStats(window: number[]): { skewness: number; kurtosis: number; peakRatio: number } {
  const n = window.length;
  const mean = window.reduce((a, b) => a + b, 0) / n;
  const variance = window.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / n;
  const std = Math.sqrt(variance);
  
  if (std === 0) return { skewness: 0, kurtosis: 0, peakRatio: 0 };
  
  const skewness = window.reduce((sum, v) => sum + Math.pow((v - mean) / std, 3), 0) / n;
  const kurtosis = window.reduce((sum, v) => sum + Math.pow((v - mean) / std, 4), 0) / n - 3;
  
  const max = Math.max(...window);
  const min = Math.min(...window);
  const peakRatio = std > 0 ? (max - min) / std : 0;
  
  return { skewness, kurtosis, peakRatio };
}

function createEmptyTemporalStability(): TemporalStabilityFeatures {
  return {
    windowCoherence: 0,
    beatMorphologySimilarity: 0,
    crossChannelAgreement: 0,
    morphologyShiftPenalty: 1,
    noiseSuppressionModifier: 0.5,
  };
}
