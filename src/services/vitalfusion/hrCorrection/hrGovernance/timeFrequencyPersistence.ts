/**
 * Time-Frequency Enforcement
 * id: spectrasense.hr.time_frequency_enforcement
 * 
 * Forces persistent-energy selection instead of single-peak FFT errors.
 * Requires frequency persistence across multiple time windows (STFT).
 */

import type { FrequencyPersistenceResult } from './types';

/**
 * Compute STFT persistence for HR frequency selection
 * @param signal - rPPG signal (typically green channel)
 * @param fps - Frames per second
 * @param windowSizeSeconds - Size of each analysis window (default 4s)
 * @param overlapPercent - Overlap between windows (default 50%)
 * @param minPersistenceRatio - Minimum ratio of windows where frequency must appear (default 0.6)
 */
export function computeSTFTPersistence(
  signal: number[],
  fps: number,
  windowSizeSeconds: number = 4,
  overlapPercent: number = 50,
  minPersistenceRatio: number = 0.6
): FrequencyPersistenceResult {
  const windowSamples = Math.round(fps * windowSizeSeconds);
  const hopSamples = Math.round(windowSamples * (1 - overlapPercent / 100));
  
  // Ensure we have enough signal
  if (signal.length < windowSamples) {
    return {
      persistentFrequencyHz: null,
      persistenceScore: 0,
      windowResults: [],
      isPersistent: false
    };
  }
  
  const windowResults: { windowIdx: number; peakHz: number; power: number }[] = [];
  const frequencyBins: Map<number, { count: number; totalPower: number }> = new Map();
  
  // Slide window across signal
  let windowIdx = 0;
  for (let start = 0; start + windowSamples <= signal.length; start += hopSamples) {
    const windowSignal = signal.slice(start, start + windowSamples);
    const { peakHz, power } = computeWindowPeak(windowSignal, fps);
    
    if (peakHz > 0) {
      windowResults.push({ windowIdx, peakHz, power });
      
      // Bin frequency to nearest 0.05 Hz (3 bpm)
      const binnedHz = Math.round(peakHz * 20) / 20;
      const existing = frequencyBins.get(binnedHz) || { count: 0, totalPower: 0 };
      frequencyBins.set(binnedHz, {
        count: existing.count + 1,
        totalPower: existing.totalPower + power
      });
    }
    windowIdx++;
  }
  
  if (windowResults.length === 0) {
    return {
      persistentFrequencyHz: null,
      persistenceScore: 0,
      windowResults,
      isPersistent: false
    };
  }
  
  // Find most persistent frequency
  let maxCount = 0;
  let persistentHz = 0;
  for (const [hz, data] of frequencyBins) {
    if (data.count > maxCount) {
      maxCount = data.count;
      persistentHz = hz;
    }
  }
  
  const persistenceScore = maxCount / windowResults.length;
  const isPersistent = persistenceScore >= minPersistenceRatio;
  
  if (!isPersistent && persistentHz > 0) {
    console.log(`⚠️ LOW PERSISTENCE: HR ${(persistentHz * 60).toFixed(0)} bpm only in ${(persistenceScore * 100).toFixed(0)}% of windows (need ${(minPersistenceRatio * 100).toFixed(0)}%)`);
  }
  
  return {
    persistentFrequencyHz: persistentHz,
    persistenceScore,
    windowResults,
    isPersistent
  };
}

/**
 * Compute the dominant peak in a single window using FFT
 */
function computeWindowPeak(signal: number[], fps: number): { peakHz: number; power: number } {
  const n = signal.length;
  
  // Apply Hanning window to reduce spectral leakage
  const windowed = signal.map((v, i) => 
    v * (0.5 - 0.5 * Math.cos(2 * Math.PI * i / (n - 1)))
  );
  
  // Remove DC component
  const mean = windowed.reduce((a, b) => a + b, 0) / n;
  const centered = windowed.map(v => v - mean);
  
  const freqResolution = fps / n;
  
  let maxPower = 0;
  let peakHz = 0;
  
  // HR range: 0.7-3.5 Hz (42-210 bpm)
  const minBin = Math.floor(0.7 / freqResolution);
  const maxBin = Math.ceil(3.5 / freqResolution);
  
  for (let k = minBin; k <= Math.min(maxBin, Math.floor(n / 2)); k++) {
    let real = 0, imag = 0;
    for (let i = 0; i < n; i++) {
      const angle = -2 * Math.PI * k * i / n;
      real += centered[i] * Math.cos(angle);
      imag += centered[i] * Math.sin(angle);
    }
    const power = (real * real + imag * imag) / n;
    
    if (power > maxPower) {
      maxPower = power;
      peakHz = k * freqResolution;
    }
  }
  
  return { peakHz, power: maxPower };
}

/**
 * Get all persistent candidates above minimum persistence threshold
 */
export function getPersistentCandidates(
  signal: number[],
  fps: number,
  minPersistenceRatio: number = 0.4
): { frequencyHz: number; persistenceScore: number; avgPower: number }[] {
  const windowSizeSeconds = 4;
  const overlapPercent = 50;
  const windowSamples = Math.round(fps * windowSizeSeconds);
  const hopSamples = Math.round(windowSamples * (1 - overlapPercent / 100));
  
  if (signal.length < windowSamples) {
    return [];
  }
  
  const frequencyBins: Map<number, { count: number; totalPower: number }> = new Map();
  let totalWindows = 0;
  
  for (let start = 0; start + windowSamples <= signal.length; start += hopSamples) {
    const windowSignal = signal.slice(start, start + windowSamples);
    const { peakHz, power } = computeWindowPeak(windowSignal, fps);
    
    if (peakHz > 0) {
      const binnedHz = Math.round(peakHz * 20) / 20;
      const existing = frequencyBins.get(binnedHz) || { count: 0, totalPower: 0 };
      frequencyBins.set(binnedHz, {
        count: existing.count + 1,
        totalPower: existing.totalPower + power
      });
    }
    totalWindows++;
  }
  
  const candidates: { frequencyHz: number; persistenceScore: number; avgPower: number }[] = [];
  
  for (const [hz, data] of frequencyBins) {
    const persistenceScore = data.count / totalWindows;
    if (persistenceScore >= minPersistenceRatio) {
      candidates.push({
        frequencyHz: hz,
        persistenceScore,
        avgPower: data.totalPower / data.count
      });
    }
  }
  
  // Sort by persistence score descending
  return candidates.sort((a, b) => b.persistenceScore - a.persistenceScore);
}
