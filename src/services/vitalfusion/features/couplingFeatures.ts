/**
 * Stage 1B: Cardio-Respiratory Coupling Features
 * RSA strength, HR-RR phase locking, envelope modulation
 */

import { CouplingFeatures } from './types';

const MIN_STABLE_RESPIRATORY_CYCLES = 3;
const RSA_FREQUENCY_RANGE = { min: 0.15, max: 0.4 }; // Hz

/**
 * Extract cardio-respiratory coupling features
 */
export function extractCouplingFeatures(
  rppgWaveform: number[],
  heartRateSignal: number[],
  sampleRate: number = 30
): CouplingFeatures {
  if (!rppgWaveform || rppgWaveform.length < sampleRate * 5) {
    return createEmptyCouplingFeatures();
  }

  // Extract respiratory signal from rPPG envelope
  const respiratorySignal = extractRespiratoryFromEnvelope(rppgWaveform, sampleRate);
  
  // Check for stable respiratory phase
  const stableRespiratoryPhase = checkRespiratoryStability(respiratorySignal, sampleRate);
  
  if (!stableRespiratoryPhase) {
    return {
      ...createEmptyCouplingFeatures(),
      stableRespiratoryPhase: false,
      windowValid: false,
    };
  }

  // Compute RSA strength
  const rsaStrength = computeRSAStrength(heartRateSignal, respiratorySignal, sampleRate);
  
  // Compute HR-RR phase locking value
  const hrRrPhaseLocking = computePhaseLockingValue(heartRateSignal, respiratorySignal, sampleRate);
  
  // Compute respiration-induced rPPG envelope modulation
  const rppgEnvelopeModulation = computeEnvelopeModulation(rppgWaveform, respiratorySignal, sampleRate);
  
  // Combined coupling score [0, 1]
  const couplingScore = computeCouplingScore(rsaStrength, hrRrPhaseLocking, rppgEnvelopeModulation);

  return {
    rsaStrength,
    hrRrPhaseLocking,
    rppgEnvelopeModulation,
    couplingScore,
    stableRespiratoryPhase,
    windowValid: true,
  };
}

function extractRespiratoryFromEnvelope(waveform: number[], sampleRate: number): number[] {
  // Extract envelope using Hilbert-like approach (simplified)
  const envelope: number[] = [];
  const windowSize = Math.floor(sampleRate / 2); // 0.5 second window
  
  for (let i = windowSize; i < waveform.length - windowSize; i++) {
    const window = waveform.slice(i - windowSize, i + windowSize);
    const max = Math.max(...window);
    const min = Math.min(...window);
    envelope.push((max + min) / 2);
  }
  
  // Low-pass filter for respiratory band (0.1-0.5 Hz)
  return lowPassFilter(envelope, sampleRate, 0.5);
}

function lowPassFilter(signal: number[], sampleRate: number, cutoffHz: number): number[] {
  const alpha = cutoffHz / (sampleRate / 2);
  const filtered: number[] = [signal[0]];
  
  for (let i = 1; i < signal.length; i++) {
    filtered.push(alpha * signal[i] + (1 - alpha) * filtered[i - 1]);
  }
  
  return filtered;
}

function checkRespiratoryStability(respiratorySignal: number[], sampleRate: number): boolean {
  if (respiratorySignal.length < sampleRate * 10) return false; // Need at least 10 seconds
  
  // Count zero crossings to estimate respiratory cycles
  let crossings = 0;
  const mean = respiratorySignal.reduce((a, b) => a + b, 0) / respiratorySignal.length;
  
  for (let i = 1; i < respiratorySignal.length; i++) {
    if ((respiratorySignal[i - 1] - mean) * (respiratorySignal[i] - mean) < 0) {
      crossings++;
    }
  }
  
  const cycles = crossings / 2;
  return cycles >= MIN_STABLE_RESPIRATORY_CYCLES;
}

function computeRSAStrength(
  heartRateSignal: number[],
  respiratorySignal: number[],
  sampleRate: number
): number {
  if (heartRateSignal.length < sampleRate * 5 || respiratorySignal.length < sampleRate * 5) {
    return 0;
  }
  
  // Compute HRV in respiratory frequency band
  const hrvSpectrum = computeSimpleSpectrum(heartRateSignal, sampleRate);
  
  // Sum power in RSA band (0.15-0.4 Hz)
  let rsaPower = 0;
  let totalPower = 0;
  
  hrvSpectrum.forEach((power, idx) => {
    const freq = (idx * sampleRate) / (hrvSpectrum.length * 2);
    totalPower += power;
    if (freq >= RSA_FREQUENCY_RANGE.min && freq <= RSA_FREQUENCY_RANGE.max) {
      rsaPower += power;
    }
  });
  
  return totalPower > 0 ? rsaPower / totalPower : 0;
}

function computePhaseLockingValue(
  heartRateSignal: number[],
  respiratorySignal: number[],
  sampleRate: number
): number {
  const minLength = Math.min(heartRateSignal.length, respiratorySignal.length);
  if (minLength < sampleRate * 3) return 0;
  
  // Compute instantaneous phases using Hilbert-like transform
  const hrPhase = computeInstantaneousPhase(heartRateSignal.slice(0, minLength));
  const rrPhase = computeInstantaneousPhase(respiratorySignal.slice(0, minLength));
  
  // Compute phase difference
  const phaseDiffs: number[] = [];
  for (let i = 0; i < minLength; i++) {
    const diff = hrPhase[i] - rrPhase[i];
    phaseDiffs.push(diff);
  }
  
  // PLV = |mean(exp(i * phaseDiff))|
  let sumCos = 0;
  let sumSin = 0;
  
  for (const diff of phaseDiffs) {
    sumCos += Math.cos(diff);
    sumSin += Math.sin(diff);
  }
  
  const plv = Math.sqrt(sumCos * sumCos + sumSin * sumSin) / phaseDiffs.length;
  return Math.min(1, plv);
}

function computeInstantaneousPhase(signal: number[]): number[] {
  // Simplified phase estimation using zero-crossing approach
  const phases: number[] = [];
  const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
  
  let phase = 0;
  let lastCrossing = 0;
  
  for (let i = 0; i < signal.length; i++) {
    if (i > 0 && (signal[i - 1] - mean) * (signal[i] - mean) < 0) {
      // Zero crossing detected
      const cycleLength = i - lastCrossing;
      lastCrossing = i;
      phase += Math.PI;
    } else {
      // Interpolate phase
      phase += Math.PI / Math.max(1, signal.length / 10);
    }
    phases.push(phase % (2 * Math.PI));
  }
  
  return phases;
}

function computeEnvelopeModulation(
  rppgWaveform: number[],
  respiratorySignal: number[],
  sampleRate: number
): number {
  // Compute rPPG envelope
  const envelope = extractEnvelope(rppgWaveform, sampleRate);
  
  const minLength = Math.min(envelope.length, respiratorySignal.length);
  if (minLength < sampleRate * 3) return 0;
  
  // Compute correlation between envelope and respiratory signal
  const correlation = computeCorrelation(
    envelope.slice(0, minLength),
    respiratorySignal.slice(0, minLength)
  );
  
  return Math.abs(correlation);
}

function extractEnvelope(waveform: number[], sampleRate: number): number[] {
  const windowSize = Math.floor(sampleRate / 3);
  const envelope: number[] = [];
  
  for (let i = windowSize; i < waveform.length - windowSize; i++) {
    const window = waveform.slice(i - windowSize, i + windowSize);
    envelope.push(Math.max(...window) - Math.min(...window));
  }
  
  return envelope;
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

function computeSimpleSpectrum(signal: number[], sampleRate: number): number[] {
  const N = signal.length;
  const spectrum: number[] = [];
  
  for (let k = 0; k < N / 2; k++) {
    let real = 0;
    let imag = 0;
    
    for (let n = 0; n < N; n++) {
      const angle = (2 * Math.PI * k * n) / N;
      real += signal[n] * Math.cos(angle);
      imag -= signal[n] * Math.sin(angle);
    }
    
    spectrum.push(Math.sqrt(real * real + imag * imag) / N);
  }
  
  return spectrum;
}

function computeCouplingScore(rsa: number, plv: number, envelope: number): number {
  // Weighted combination of coupling metrics
  const weights = { rsa: 0.4, plv: 0.4, envelope: 0.2 };
  return Math.min(1, weights.rsa * rsa + weights.plv * plv + weights.envelope * envelope);
}

function createEmptyCouplingFeatures(): CouplingFeatures {
  return {
    rsaStrength: 0,
    hrRrPhaseLocking: 0,
    rppgEnvelopeModulation: 0,
    couplingScore: 0,
    stableRespiratoryPhase: false,
    windowValid: false,
  };
}
