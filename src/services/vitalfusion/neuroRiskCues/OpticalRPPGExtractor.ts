/**
 * Module 2: Optical rPPG Context Extractor
 * 
 * SINGLE RESPONSIBILITY: Extract physiological context from rPPG signals only
 * NO cross-module logic, NO inference, NO direct risk cue generation
 * 
 * rPPG is a VALIDATOR/MODULATOR, not a driver of neuro risk cues
 * 
 * Inputs: OD signals, timestamps
 * Outputs: JSON-serializable RPPGContext
 */

import type { RPPGContext } from './types';

interface ODSignalsInput {
  R: number[];
  G: number[];
  B: number[];
  timestamps?: number[];
}

export class OpticalRPPGExtractor {
  private static readonly MIN_SAMPLES = 60;
  private static readonly SAMPLING_RATE = 30; // FPS
  
  /**
   * Extract rPPG context features
   * Returns JSON-serializable object with no side effects
   * 
   * IMPORTANT: These features are context only, NOT for direct neuro inference
   */
  extract(odSignals?: ODSignalsInput): RPPGContext {
    // Validate data sufficiency
    const hasValidSignals = odSignals && 
      odSignals.G.length >= OpticalRPPGExtractor.MIN_SAMPLES;
    
    if (!hasValidSignals) {
      return this.createInsufficientDataResult();
    }
    
    // Extract HRV metrics from green channel
    const hrvMetrics = this.extractHRVMetrics(odSignals!.G);
    
    // Extract autonomic balance indicators
    const autonomicMetrics = this.extractAutonomicMetrics(hrvMetrics);
    
    // Extract signal quality metrics
    const qualityMetrics = this.extractQualityMetrics(odSignals!);
    
    return {
      // Heart rate variability
      hrvRmssd: hrvMetrics.rmssd,
      hrvLfHf: hrvMetrics.lfHf,
      hrvSdnn: hrvMetrics.sdnn,
      
      // Autonomic balance
      autonomicBalance: autonomicMetrics.balance,
      sympatheticTone: autonomicMetrics.sympathetic,
      parasympatheticTone: autonomicMetrics.parasympathetic,
      
      // Signal quality
      snr: qualityMetrics.snr,
      signalStability: qualityMetrics.stability,
      
      dataSource: 'real_rppg',
    };
  }
  
  private createInsufficientDataResult(): RPPGContext {
    return {
      hrvRmssd: 0,
      hrvLfHf: 0,
      hrvSdnn: 0,
      autonomicBalance: 0,
      sympatheticTone: 0,
      parasympatheticTone: 0,
      snr: 0,
      signalStability: 0,
      dataSource: 'insufficient_data',
    };
  }
  
  // ═══════════════════════════════════════════════════════════════════════
  // HRV EXTRACTION
  // ═══════════════════════════════════════════════════════════════════════
  
  private extractHRVMetrics(G: number[]): { rmssd: number; lfHf: number; sdnn: number } {
    // Find RR intervals from peak detection
    const peaks = this.findPeaks(G);
    
    if (peaks.length < 3) {
      return { rmssd: 30, lfHf: 1.0, sdnn: 40 };
    }
    
    // Calculate RR intervals in ms
    const rrIntervals: number[] = [];
    for (let i = 1; i < peaks.length; i++) {
      const rrMs = (peaks[i] - peaks[i - 1]) * (1000 / OpticalRPPGExtractor.SAMPLING_RATE);
      // Filter physiologically plausible RR intervals (300-2000ms = 30-200 bpm)
      if (rrMs >= 300 && rrMs <= 2000) {
        rrIntervals.push(rrMs);
      }
    }
    
    if (rrIntervals.length < 2) {
      return { rmssd: 30, lfHf: 1.0, sdnn: 40 };
    }
    
    // RMSSD: Root Mean Square of Successive Differences
    const successiveDiffs: number[] = [];
    for (let i = 1; i < rrIntervals.length; i++) {
      successiveDiffs.push(rrIntervals[i] - rrIntervals[i - 1]);
    }
    const squaredDiffs = successiveDiffs.map(d => d * d);
    const meanSquaredDiff = squaredDiffs.reduce((a, b) => a + b, 0) / squaredDiffs.length;
    const rmssd = Math.sqrt(meanSquaredDiff);
    
    // SDNN: Standard Deviation of NN intervals
    const meanRR = rrIntervals.reduce((a, b) => a + b, 0) / rrIntervals.length;
    const variance = rrIntervals.reduce((sum, rr) => sum + Math.pow(rr - meanRR, 2), 0) / rrIntervals.length;
    const sdnn = Math.sqrt(variance);
    
    // LF/HF ratio (simplified estimation)
    // LF (0.04-0.15 Hz) = sympathetic + parasympathetic
    // HF (0.15-0.4 Hz) = parasympathetic
    const lfHf = this.estimateLfHfRatio(rrIntervals);
    
    return {
      rmssd: Math.max(10, Math.min(150, rmssd)),
      lfHf: Math.max(0.2, Math.min(5, lfHf)),
      sdnn: Math.max(20, Math.min(200, sdnn)),
    };
  }
  
  private findPeaks(signal: number[]): number[] {
    const peaks: number[] = [];
    const smoothed = this.smoothSignal(signal, 3);
    
    // Adaptive threshold
    const mean = smoothed.reduce((a, b) => a + b, 0) / smoothed.length;
    const threshold = mean * 1.1;
    
    for (let i = 2; i < smoothed.length - 2; i++) {
      if (
        smoothed[i] > threshold &&
        smoothed[i] > smoothed[i - 1] &&
        smoothed[i] > smoothed[i - 2] &&
        smoothed[i] >= smoothed[i + 1] &&
        smoothed[i] >= smoothed[i + 2]
      ) {
        // Ensure minimum distance between peaks (physiologically plausible)
        if (peaks.length === 0 || i - peaks[peaks.length - 1] > 9) { // ~300ms at 30fps
          peaks.push(i);
        }
      }
    }
    
    return peaks;
  }
  
  private smoothSignal(signal: number[], windowSize: number): number[] {
    const result: number[] = [];
    for (let i = 0; i < signal.length; i++) {
      const start = Math.max(0, i - windowSize);
      const end = Math.min(signal.length, i + windowSize + 1);
      const window = signal.slice(start, end);
      result.push(window.reduce((a, b) => a + b, 0) / window.length);
    }
    return result;
  }
  
  private estimateLfHfRatio(rrIntervals: number[]): number {
    // Simplified LF/HF estimation based on RR interval variability patterns
    // Low variability in short-term = higher sympathetic (higher LF/HF)
    // High variability in short-term = higher parasympathetic (lower LF/HF)
    
    if (rrIntervals.length < 5) return 1.0;
    
    // Short-term variability (HF proxy)
    const shortTermDiffs: number[] = [];
    for (let i = 1; i < rrIntervals.length; i++) {
      shortTermDiffs.push(Math.abs(rrIntervals[i] - rrIntervals[i - 1]));
    }
    const hfProxy = shortTermDiffs.reduce((a, b) => a + b, 0) / shortTermDiffs.length;
    
    // Longer-term variability (LF proxy)
    const mean = rrIntervals.reduce((a, b) => a + b, 0) / rrIntervals.length;
    const deviations = rrIntervals.map(rr => Math.abs(rr - mean));
    const lfProxy = deviations.reduce((a, b) => a + b, 0) / deviations.length;
    
    // LF/HF ratio
    return hfProxy > 0 ? lfProxy / hfProxy : 1.0;
  }
  
  // ═══════════════════════════════════════════════════════════════════════
  // AUTONOMIC METRICS
  // ═══════════════════════════════════════════════════════════════════════
  
  private extractAutonomicMetrics(hrv: { rmssd: number; lfHf: number; sdnn: number }): {
    balance: number;
    sympathetic: number;
    parasympathetic: number;
  } {
    // Parasympathetic tone ~ RMSSD
    // Normalize RMSSD: typical range 20-80ms for healthy adults
    const parasympathetic = Math.min(1, Math.max(0, (hrv.rmssd - 15) / 80));
    
    // Sympathetic tone ~ inversely related to HF, positively to LF/HF
    const sympathetic = Math.min(1, Math.max(0, hrv.lfHf / 3));
    
    // Balance: 0 = sympathetic dominant, 1 = balanced, > 1 = parasympathetic dominant
    const balance = parasympathetic / Math.max(0.1, sympathetic);
    
    return {
      balance: Math.min(2, balance),
      sympathetic,
      parasympathetic,
    };
  }
  
  // ═══════════════════════════════════════════════════════════════════════
  // SIGNAL QUALITY
  // ═══════════════════════════════════════════════════════════════════════
  
  private extractQualityMetrics(od: ODSignalsInput): { snr: number; stability: number } {
    const G = od.G;
    
    // SNR estimation
    const mean = G.reduce((a, b) => a + b, 0) / G.length;
    const variance = G.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / G.length;
    const std = Math.sqrt(variance);
    
    // Simple SNR in dB
    const snr = mean > 0 && std > 0 ? 20 * Math.log10(mean / std) : 0;
    
    // Stability: inverse of coefficient of variation
    const cv = mean > 0 ? std / mean : 1;
    const stability = Math.max(0, 1 - cv);
    
    return {
      snr: Math.max(0, Math.min(50, snr)),
      stability: Math.min(1, stability),
    };
  }
}
