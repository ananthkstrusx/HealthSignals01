/**
 * MODULE 4: Breath Variability & Rhythm Stability
 * Analyzes inter-breath interval patterns and rhythm regularity
 */

import { BreathVariabilityOutput } from './types';

export class BreathVariabilityAnalyzer {
  private readonly MIN_RR = 6;
  private readonly MAX_RR = 30;
  private readonly TACHYPNEA_THRESHOLD = 22;
  private readonly BRADYPNEA_THRESHOLD = 10;

  /**
   * Analyze breath variability and rhythm stability
   */
  analyze(
    respiratorySignal: number[],
    frameRate: number,
    estimatedRR: number
  ): BreathVariabilityOutput {
    if (respiratorySignal.length < frameRate * 10) {
      return this.createDefaultResult();
    }

    // Detect breath peaks to compute inter-breath intervals
    const breathPeaks = this.detectBreathPeaks(respiratorySignal, frameRate);
    
    // Compute inter-breath intervals
    const ibiData = this.computeInterBreathIntervals(breathPeaks, frameRate);
    
    // Variability score (based on IBI coefficient of variation)
    const variabilityScore = this.computeVariabilityScore(ibiData.intervals);
    
    // Rhythm stability score
    const rhythmStabilityScore = this.computeRhythmStability(ibiData.intervals, estimatedRR);
    
    // Detect irregular patterns
    const irregularPatternDetected = this.detectIrregularPatterns(ibiData.intervals);
    
    // Detect tachypnea/bradypnea trends
    const tachypneaTrend = this.detectTachypneaTrend(estimatedRR, ibiData.intervals);
    const bradypneaTrend = this.detectBradypneaTrend(estimatedRR, ibiData.intervals);

    return {
      variabilityScore,
      rhythmStabilityScore,
      interBreathIntervalCV: ibiData.cv,
      irregularPatternDetected,
      tachypneaTrend,
      bradypneaTrend
    };
  }

  /**
   * Detect breath peaks in respiratory signal
   */
  private detectBreathPeaks(signal: number[], frameRate: number): number[] {
    const peaks: number[] = [];
    const minPeakDistance = Math.floor(frameRate * 2); // Minimum 2 seconds between breaths
    
    // Smooth the signal
    const smoothed = this.smooth(signal, Math.floor(frameRate * 0.2));
    
    let lastPeakIdx = -minPeakDistance;
    
    for (let i = 3; i < smoothed.length - 3; i++) {
      // Check if this is a local maximum
      if (
        smoothed[i] > smoothed[i - 1] &&
        smoothed[i] > smoothed[i - 2] &&
        smoothed[i] > smoothed[i - 3] &&
        smoothed[i] > smoothed[i + 1] &&
        smoothed[i] > smoothed[i + 2] &&
        smoothed[i] > smoothed[i + 3] &&
        i - lastPeakIdx >= minPeakDistance
      ) {
        peaks.push(i);
        lastPeakIdx = i;
      }
    }

    return peaks;
  }

  /**
   * Compute inter-breath intervals from peaks
   */
  private computeInterBreathIntervals(peaks: number[], frameRate: number): {
    intervals: number[];
    cv: number;
  } {
    if (peaks.length < 2) {
      return { intervals: [], cv: 0 };
    }

    const intervals: number[] = [];
    for (let i = 1; i < peaks.length; i++) {
      const interval = (peaks[i] - peaks[i - 1]) / frameRate; // in seconds
      
      // Filter physiologically plausible intervals (2-10 seconds = 6-30 breaths/min)
      if (interval >= 2 && interval <= 10) {
        intervals.push(interval);
      }
    }

    if (intervals.length < 2) {
      return { intervals, cv: 0 };
    }

    // Compute coefficient of variation
    const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const variance = intervals.reduce((sum, i) => sum + Math.pow(i - mean, 2), 0) / intervals.length;
    const cv = mean > 0 ? Math.sqrt(variance) / mean : 0;

    return { intervals, cv };
  }

  /**
   * Compute variability score from IBI data
   */
  private computeVariabilityScore(intervals: number[]): number {
    if (intervals.length < 3) {
      return 0.5;
    }

    const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const variance = intervals.reduce((sum, i) => sum + Math.pow(i - mean, 2), 0) / intervals.length;
    const cv = mean > 0 ? Math.sqrt(variance) / mean : 0;

    // Normal breath variability CV is typically 0.1-0.25
    // Higher variability suggests stress or respiratory irregularity
    
    // Score: 1 = low variability (stable), 0 = high variability (unstable)
    // Invert and normalize
    return Math.max(0, Math.min(1, 1 - (cv - 0.1) / 0.4));
  }

  /**
   * Compute rhythm stability score
   */
  private computeRhythmStability(intervals: number[], expectedRR: number): number {
    if (intervals.length < 3) {
      return 0.5;
    }

    const expectedInterval = 60 / expectedRR; // seconds per breath
    
    // Compute deviation from expected interval
    const deviations = intervals.map(i => Math.abs(i - expectedInterval) / expectedInterval);
    const meanDeviation = deviations.reduce((a, b) => a + b, 0) / deviations.length;

    // Score: 1 = matches expected rhythm, 0 = highly irregular
    return Math.max(0, Math.min(1, 1 - meanDeviation));
  }

  /**
   * Detect irregular breathing patterns
   */
  private detectIrregularPatterns(intervals: number[]): boolean {
    if (intervals.length < 5) {
      return false;
    }

    // Check for sudden changes in intervals
    let suddenChanges = 0;
    for (let i = 1; i < intervals.length; i++) {
      const change = Math.abs(intervals[i] - intervals[i - 1]) / intervals[i - 1];
      if (change > 0.5) { // >50% change
        suddenChanges++;
      }
    }

    // If more than 30% of transitions show sudden changes
    return suddenChanges / (intervals.length - 1) > 0.3;
  }

  /**
   * Detect tachypnea trend
   */
  private detectTachypneaTrend(estimatedRR: number, intervals: number[]): boolean {
    if (estimatedRR > this.TACHYPNEA_THRESHOLD) {
      return true;
    }

    if (intervals.length < 5) {
      return false;
    }

    // Check if recent intervals are shorter (faster breathing)
    const recentIntervals = intervals.slice(-3);
    const olderIntervals = intervals.slice(0, -3);
    
    if (olderIntervals.length === 0) return false;
    
    const recentMean = recentIntervals.reduce((a, b) => a + b, 0) / recentIntervals.length;
    const olderMean = olderIntervals.reduce((a, b) => a + b, 0) / olderIntervals.length;

    // Trend towards faster breathing
    return recentMean < olderMean * 0.8 && 60 / recentMean > this.TACHYPNEA_THRESHOLD;
  }

  /**
   * Detect bradypnea trend
   */
  private detectBradypneaTrend(estimatedRR: number, intervals: number[]): boolean {
    if (estimatedRR < this.BRADYPNEA_THRESHOLD) {
      return true;
    }

    if (intervals.length < 5) {
      return false;
    }

    // Check if recent intervals are longer (slower breathing)
    const recentIntervals = intervals.slice(-3);
    const olderIntervals = intervals.slice(0, -3);
    
    if (olderIntervals.length === 0) return false;
    
    const recentMean = recentIntervals.reduce((a, b) => a + b, 0) / recentIntervals.length;
    const olderMean = olderIntervals.reduce((a, b) => a + b, 0) / olderIntervals.length;

    // Trend towards slower breathing
    return recentMean > olderMean * 1.2 && 60 / recentMean < this.BRADYPNEA_THRESHOLD;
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
   * Create default result for insufficient data
   */
  private createDefaultResult(): BreathVariabilityOutput {
    return {
      variabilityScore: 0.5,
      rhythmStabilityScore: 0.5,
      interBreathIntervalCV: 0.2,
      irregularPatternDetected: false,
      tachypneaTrend: false,
      bradypneaTrend: false
    };
  }
}

export const breathVariabilityAnalyzer = new BreathVariabilityAnalyzer();
