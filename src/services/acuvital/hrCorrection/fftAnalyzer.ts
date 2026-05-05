/**
 * FFT-based Heart Rate Analyzer
 * Computes HR estimate from frequency domain analysis
 * 
 * INCLUDES: Fundamental Frequency Resolver to fix sub-harmonic collapse
 * INCLUDES: Raw rPPG HR Correction Governors (pre-FFT layer)
 */

import type { HRFFTEstimate, HRRawWaveform } from './types';
import { resolveFundamentalFrequency, type FundamentalFrequencyResult } from './fundamentalFrequencyResolver';
import { applyPreFormulaGuard, updateRRFrequency, type PreFormulaGuardResult } from './hrGovernance';
import { RAW_HR_BAND } from './rawGovernors/bandConstraint';
import { rejectRRHarmonicsRaw } from './rawGovernors/rrHarmonicRejectionRaw';
import type { FrequencyCandidate } from './rawGovernors/types';

// Store last governance result for diagnostics
let lastGovernanceResult: PreFormulaGuardResult | null = null;

/**
 * Get the last HR governance result (for diagnostics)
 */
export function getLastGovernanceResult(): PreFormulaGuardResult | null {
  return lastGovernanceResult;
}

/**
 * RAW FFT HR ONLY MODE
 * Set to FALSE to enable Fundamental Frequency Resolver
 * This fixes sub-harmonic collapse that can cause HR underestimation
 */
export const RAW_FFT_HR_ONLY = false;

// Store last resolution result for diagnostics
let lastResolutionResult: FundamentalFrequencyResult | null = null;

/**
 * Get the last fundamental frequency resolution result (for diagnostics)
 */
export function getLastResolutionResult(): FundamentalFrequencyResult | null {
  return lastResolutionResult;
}

/**
 * Compute HR estimate using FFT analysis with Fundamental Frequency Resolution
 */
export function computeFFTHeartRate(waveform: HRRawWaveform): HRFFTEstimate {
  const { greenChannel, fps } = waveform;
  
  if (greenChannel.length < fps * 2) { // Need at least 2 seconds
    return createEmptyFFTEstimate();
  }

  // Use last 5 seconds of data for stability (or all if less)
  const windowSamples = Math.min(greenChannel.length, Math.round(fps * 5));
  const signal = greenChannel.slice(-windowSamples);
  
  // Zero-pad to next power of 2 for efficient FFT
  const fftSize = nextPowerOf2(signal.length);
  const paddedSignal = [...signal, ...Array(fftSize - signal.length).fill(0)];
  
  // Compute FFT
  const { real, imag } = computeFFT(paddedSignal);
  
  // Compute power spectrum
  const powerSpectrum: number[] = [];
  const frequencyBins: number[] = [];
  const freqResolution = fps / fftSize;
  
  for (let i = 0; i < fftSize / 2; i++) {
    const power = real[i] * real[i] + imag[i] * imag[i];
    powerSpectrum.push(power);
    frequencyBins.push(i * freqResolution);
  }
  
  // Find dominant frequency in HR range using RAW GOVERNOR band constraint
  // CRITICAL: Narrowed from 0.7-3.5 Hz to 0.7-2.0 Hz (42-120 BPM)
  const minFreqIdx = Math.floor(RAW_HR_BAND.MIN_HZ / freqResolution);
  const maxFreqIdx = Math.ceil(RAW_HR_BAND.MAX_HZ / freqResolution);
  
  console.log(`🔒 RAW GOVERNOR [Band Constraint]: Searching ${RAW_HR_BAND.MIN_HZ}-${RAW_HR_BAND.MAX_HZ} Hz (${RAW_HR_BAND.MIN_HZ * 60}-${RAW_HR_BAND.MAX_HZ * 60} BPM)`);
  
  let maxPower = 0;
  let dominantIdx = minFreqIdx;
  let totalPowerInRange = 0;
  let noisePower = 0;
  
  for (let i = minFreqIdx; i <= Math.min(maxFreqIdx, powerSpectrum.length - 1); i++) {
    totalPowerInRange += powerSpectrum[i];
    if (powerSpectrum[i] > maxPower) {
      maxPower = powerSpectrum[i];
      dominantIdx = i;
    }
  }
  
  // Calculate noise power (outside HR range)
  for (let i = 0; i < minFreqIdx; i++) {
    noisePower += powerSpectrum[i];
  }
  for (let i = maxFreqIdx + 1; i < powerSpectrum.length; i++) {
    noisePower += powerSpectrum[i];
  }
  
  // Parabolic interpolation for sub-bin frequency accuracy
  const dominantFrequency = parabolicInterpolation(
    powerSpectrum, 
    dominantIdx, 
    freqResolution
  );
  
  // Calculate SNR
  const signalPower = maxPower;
  const avgNoisePower = noisePower / Math.max(1, powerSpectrum.length - (maxFreqIdx - minFreqIdx));
  const snr = avgNoisePower > 0 ? 10 * Math.log10(signalPower / avgNoisePower) : 0;
  
  // Calculate initial confidence based on SNR and peak sharpness
  const peakSharpness = calculatePeakSharpness(powerSpectrum, dominantIdx);
  const initialConfidence = computeFFTConfidence(snr, peakSharpness, totalPowerInRange, maxPower);
  
  // Initial HR from simple FFT peak
  const initialHrFromFFT = dominantFrequency * 60;
  
  // ============================================
  // RAW FFT HR BYPASS
  // Skip Fundamental Frequency Resolver entirely
  // Return direct FFT peak frequency as HR
  // ============================================
  if (RAW_FFT_HR_ONLY) {
    const rawHR = Math.round(initialHrFromFFT * 10) / 10;
    console.log(`🎯 RAW FFT HR ONLY: Using direct FFT peak HR = ${rawHR} bpm (bypassing resolver)`);
    
    return {
      dominantFrequency: Math.round(dominantFrequency * 1000) / 1000,
      hrFromFFT: rawHR,
      spectralPower: powerSpectrum.slice(0, maxFreqIdx + 10),
      frequencyBins: frequencyBins.slice(0, maxFreqIdx + 10),
      snr: Math.round(snr * 10) / 10,
      confidence: Math.round(initialConfidence * 100) / 100
    };
  }
  
  // ============================================
  // FUNDAMENTAL FREQUENCY RESOLVER (when RAW_FFT_HR_ONLY = false)
  // Runs INSIDE rPPG HR estimation before HR is finalized
  // Fixes sub-harmonic collapse that causes HR to stick at ~55 bpm
  // ============================================
  const resolutionResult = resolveFundamentalFrequency(
    greenChannel,
    fps,
    initialConfidence,
    initialHrFromFFT
  );
  
  // Store for diagnostics
  lastResolutionResult = resolutionResult;
  
  // ============================================
  // HR GOVERNANCE LAYER (SpectraSense)
  // Apply all governance checks before finalizing HR
  // Rejects RR harmonics, enforces baseline band, temporal coherence
  // ============================================
  const governanceResult = applyPreFormulaGuard(
    greenChannel,
    fps,
    {
      baselineHR: resolutionResult.calibration_source === 'personal' 
        ? lastResolutionResult?.hr_rppg_final 
        : null,
      rrFrequencyHz: null, // Will be injected from respiratory estimator when available
      isResting: true
    }
  );
  
  // Store governance result for diagnostics
  lastGovernanceResult = governanceResult;
  
  // Use governed HR if available, otherwise fall back to resolution result
  let hrFromFFT: number;
  if (governanceResult.canProceed && governanceResult.governedHR !== null) {
    hrFromFFT = governanceResult.governedHR;
    console.log(`🛡️ HR GOVERNANCE: Using governed HR ${hrFromFFT} bpm (${governanceResult.governanceResult.governanceApplied.join(', ')})`);
  } else if (governanceResult.governedHR !== null) {
    // Governance blocked but has fallback
    hrFromFFT = governanceResult.governedHR;
    console.log(`⚠️ HR GOVERNANCE: Using fallback HR ${hrFromFFT} bpm (reason: ${governanceResult.reason})`);
  } else {
    // No governed HR available, use resolution result
    hrFromFFT = resolutionResult.hr_rppg_final;
    console.log(`⚠️ HR GOVERNANCE: No governed HR, using resolver HR ${hrFromFFT} bpm`);
  }
  
  const resolvedDominantFrequency = hrFromFFT / 60;
  
  // Adjust confidence based on resolution and governance
  let finalConfidence = Math.max(
    initialConfidence,
    resolutionResult.hr_confidence
  );
  
  // Reduce confidence if governance applied corrections
  if (governanceResult.governanceResult.suppressed) {
    finalConfidence *= 0.8; // 20% confidence reduction for suppressed values
  }
  
  return {
    dominantFrequency: Math.round(resolvedDominantFrequency * 1000) / 1000,
    hrFromFFT: Math.round(hrFromFFT * 10) / 10,
    spectralPower: powerSpectrum.slice(0, maxFreqIdx + 10), // Include some above HR range
    frequencyBins: frequencyBins.slice(0, maxFreqIdx + 10),
    snr: Math.round(snr * 10) / 10,
    confidence: Math.round(finalConfidence * 100) / 100
  };
}

/**
 * Compute DFT (for simplicity - in production use optimized FFT library)
 */
function computeFFT(signal: number[]): { real: number[]; imag: number[] } {
  const N = signal.length;
  const real: number[] = [];
  const imag: number[] = [];
  
  for (let k = 0; k < N; k++) {
    let sumReal = 0;
    let sumImag = 0;
    
    for (let n = 0; n < N; n++) {
      const angle = (2 * Math.PI * k * n) / N;
      sumReal += signal[n] * Math.cos(angle);
      sumImag -= signal[n] * Math.sin(angle);
    }
    
    real.push(sumReal);
    imag.push(sumImag);
  }
  
  return { real, imag };
}

/**
 * Parabolic interpolation for sub-bin frequency accuracy
 */
function parabolicInterpolation(
  spectrum: number[], 
  peakIdx: number, 
  freqResolution: number
): number {
  if (peakIdx <= 0 || peakIdx >= spectrum.length - 1) {
    return peakIdx * freqResolution;
  }
  
  const y0 = Math.log(spectrum[peakIdx - 1] + 1e-10);
  const y1 = Math.log(spectrum[peakIdx] + 1e-10);
  const y2 = Math.log(spectrum[peakIdx + 1] + 1e-10);
  
  const delta = (y0 - y2) / (2 * (y0 - 2 * y1 + y2));
  
  return (peakIdx + delta) * freqResolution;
}

/**
 * Calculate peak sharpness (Q factor proxy)
 */
function calculatePeakSharpness(spectrum: number[], peakIdx: number): number {
  if (peakIdx <= 2 || peakIdx >= spectrum.length - 3) return 0.5;
  
  const peakVal = spectrum[peakIdx];
  const neighbors = [
    spectrum[peakIdx - 2],
    spectrum[peakIdx - 1],
    spectrum[peakIdx + 1],
    spectrum[peakIdx + 2]
  ];
  const avgNeighbor = neighbors.reduce((a, b) => a + b, 0) / 4;
  
  if (avgNeighbor === 0) return 1;
  
  return Math.min(1, (peakVal / avgNeighbor - 1) / 10);
}

/**
 * Compute FFT confidence based on multiple factors
 */
function computeFFTConfidence(
  snr: number, 
  peakSharpness: number, 
  totalPower: number,
  peakPower: number
): number {
  // SNR contribution (0-1): SNR > 10 dB is good
  const snrScore = Math.min(1, Math.max(0, snr / 15));
  
  // Peak sharpness contribution
  const sharpnessScore = peakSharpness;
  
  // Peak dominance (how much of total power is in the peak)
  const dominanceScore = totalPower > 0 ? Math.min(1, peakPower / totalPower * 3) : 0;
  
  // Weighted combination
  const confidence = 0.4 * snrScore + 0.3 * sharpnessScore + 0.3 * dominanceScore;
  
  return Math.max(0, Math.min(1, confidence));
}

/**
 * Create empty FFT estimate for invalid input
 */
function createEmptyFFTEstimate(): HRFFTEstimate {
  return {
    dominantFrequency: 0,
    hrFromFFT: 0,
    spectralPower: [],
    frequencyBins: [],
    snr: 0,
    confidence: 0
  };
}

/**
 * Get next power of 2
 */
function nextPowerOf2(n: number): number {
  return Math.pow(2, Math.ceil(Math.log2(n)));
}
