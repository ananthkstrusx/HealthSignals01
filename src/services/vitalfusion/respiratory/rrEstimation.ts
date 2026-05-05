/**
 * MODULE 2: Respiratory Rate (RR) Estimation
 * Estimates RR using spectral and time-domain analysis
 */

import { RespiratoryRateOutput } from './types';

export class RespiratoryRateEstimator {
  private readonly MIN_RR = 6; // breaths/min
  private readonly MAX_RR = 30; // breaths/min
  private readonly NORMAL_RR_LOW = 12;
  private readonly NORMAL_RR_HIGH = 20;

  /**
   * Estimate respiratory rate from respiratory waveform
   */
  estimate(
    respiratorySignal: number[],
    frameRate: number,
    signalQuality: number
  ): RespiratoryRateOutput {
    if (respiratorySignal.length < frameRate * 5) {
      return this.createLowConfidenceResult();
    }

    // Spectral analysis (FFT-based)
    const spectralResult = this.spectralAnalysis(respiratorySignal, frameRate);
    
    // Time-domain analysis (peak counting)
    const timeDomainRR = this.timeDomainAnalysis(respiratorySignal, frameRate);
    
    // Fuse estimates with quality weighting
    const fusedRR = this.fuseEstimates(spectralResult.rr, timeDomainRR, spectralResult.peakStrength);
    
    // Apply physiological bounds
    const boundedRR = Math.max(this.MIN_RR, Math.min(this.MAX_RR, fusedRR));
    
    // Compute confidence
    const confidence = this.computeConfidence(
      spectralResult.rr,
      timeDomainRR,
      spectralResult.peakStrength,
      signalQuality
    );

    return {
      estimatedRR: Math.round(boundedRR * 10) / 10,
      rrConfidence: confidence,
      spectralPeakFrequency: spectralResult.peakFreq,
      timeDomainRR,
      fusedRR: boundedRR
    };
  }

  /**
   * FFT-based spectral analysis for RR estimation
   */
  private spectralAnalysis(signal: number[], frameRate: number): {
    rr: number;
    peakFreq: number;
    peakStrength: number;
  } {
    const n = signal.length;
    
    // Simple DFT for respiratory frequency range
    const minFreq = this.MIN_RR / 60; // Convert to Hz
    const maxFreq = this.MAX_RR / 60;
    const freqResolution = frameRate / n;
    
    let maxPower = 0;
    let peakFreq = 0.2; // Default ~12 breaths/min
    
    const startBin = Math.floor(minFreq / freqResolution);
    const endBin = Math.ceil(maxFreq / freqResolution);
    
    for (let k = startBin; k <= Math.min(endBin, n / 2); k++) {
      const freq = k * freqResolution;
      
      // Compute DFT at this frequency
      let real = 0, imag = 0;
      for (let i = 0; i < n; i++) {
        const angle = -2 * Math.PI * k * i / n;
        real += signal[i] * Math.cos(angle);
        imag += signal[i] * Math.sin(angle);
      }
      
      const power = (real * real + imag * imag) / n;
      
      if (power > maxPower) {
        maxPower = power;
        peakFreq = freq;
      }
    }

    // Compute total power in respiratory band for peak strength
    let totalPower = 0;
    for (let k = startBin; k <= Math.min(endBin, n / 2); k++) {
      let real = 0, imag = 0;
      for (let i = 0; i < n; i++) {
        const angle = -2 * Math.PI * k * i / n;
        real += signal[i] * Math.cos(angle);
        imag += signal[i] * Math.sin(angle);
      }
      totalPower += (real * real + imag * imag) / n;
    }

    const peakStrength = totalPower > 0 ? maxPower / totalPower : 0;
    const rr = peakFreq * 60; // Convert Hz to breaths/min

    return { rr, peakFreq, peakStrength };
  }

  /**
   * Time-domain analysis using peak counting
   */
  private timeDomainAnalysis(signal: number[], frameRate: number): number {
    if (signal.length < frameRate * 3) {
      return 15; // Default fallback
    }

    // Find peaks in the signal
    const peaks = this.findPeaks(signal, frameRate);
    
    if (peaks.length < 2) {
      return 15;
    }

    // Calculate inter-peak intervals
    const intervals: number[] = [];
    for (let i = 1; i < peaks.length; i++) {
      intervals.push((peaks[i] - peaks[i - 1]) / frameRate); // Convert to seconds
    }

    // Filter out physiologically implausible intervals
    const validIntervals = intervals.filter(
      interval => interval >= 2 && interval <= 10 // 6-30 breaths/min range
    );

    if (validIntervals.length === 0) {
      return 15;
    }

    // Median interval for robustness
    validIntervals.sort((a, b) => a - b);
    const medianInterval = validIntervals[Math.floor(validIntervals.length / 2)];
    
    return 60 / medianInterval; // Convert to breaths/min
  }

  /**
   * Find peaks in respiratory signal
   */
  private findPeaks(signal: number[], frameRate: number): number[] {
    const peaks: number[] = [];
    const minPeakDistance = Math.floor(frameRate * 2); // Minimum 2 seconds between peaks
    
    // Smooth the signal first
    const smoothed = this.smooth(signal, Math.floor(frameRate * 0.3));
    
    let lastPeakIdx = -minPeakDistance;
    
    for (let i = 2; i < smoothed.length - 2; i++) {
      if (
        smoothed[i] > smoothed[i - 1] &&
        smoothed[i] > smoothed[i - 2] &&
        smoothed[i] > smoothed[i + 1] &&
        smoothed[i] > smoothed[i + 2] &&
        i - lastPeakIdx >= minPeakDistance
      ) {
        peaks.push(i);
        lastPeakIdx = i;
      }
    }

    return peaks;
  }

  /**
   * Simple smoothing filter
   */
  private smooth(signal: number[], windowSize: number): number[] {
    const result: number[] = [];
    for (let i = 0; i < signal.length; i++) {
      const start = Math.max(0, i - windowSize);
      const end = Math.min(signal.length, i + windowSize + 1);
      const window = signal.slice(start, end);
      result.push(window.reduce((a, b) => a + b, 0) / window.length);
    }
    return result;
  }

  /**
   * Fuse spectral and time-domain estimates
   */
  private fuseEstimates(spectralRR: number, timeDomainRR: number, spectralStrength: number): number {
    // Weight by spectral peak strength
    const spectralWeight = Math.min(0.7, spectralStrength * 2);
    const timeDomainWeight = 1 - spectralWeight;
    
    return spectralRR * spectralWeight + timeDomainRR * timeDomainWeight;
  }

  /**
   * Compute confidence score for RR estimate
   */
  private computeConfidence(
    spectralRR: number,
    timeDomainRR: number,
    spectralStrength: number,
    signalQuality: number
  ): number {
    // Agreement between methods
    const methodAgreement = 1 - Math.min(1, Math.abs(spectralRR - timeDomainRR) / 10);
    
    // Physiological plausibility
    const plausibility = this.computePlausibility(spectralRR);
    
    // Combined confidence
    const confidence = (
      signalQuality * 0.3 +
      spectralStrength * 0.3 +
      methodAgreement * 0.25 +
      plausibility * 0.15
    );

    return Math.min(1, Math.max(0, confidence));
  }

  /**
   * Compute physiological plausibility score
   */
  private computePlausibility(rr: number): number {
    if (rr >= this.NORMAL_RR_LOW && rr <= this.NORMAL_RR_HIGH) {
      return 1;
    } else if (rr >= this.MIN_RR && rr <= this.MAX_RR) {
      // Reduced plausibility for values outside normal range
      const distanceFromNormal = Math.min(
        Math.abs(rr - this.NORMAL_RR_LOW),
        Math.abs(rr - this.NORMAL_RR_HIGH)
      );
      return Math.max(0.5, 1 - distanceFromNormal / 10);
    }
    return 0.3;
  }

  /**
   * Create low confidence result for insufficient data
   */
  private createLowConfidenceResult(): RespiratoryRateOutput {
    return {
      estimatedRR: 15,
      rrConfidence: 0.3,
      spectralPeakFrequency: 0.25,
      timeDomainRR: 15,
      fusedRR: 15
    };
  }
}

export const respiratoryRateEstimator = new RespiratoryRateEstimator();
