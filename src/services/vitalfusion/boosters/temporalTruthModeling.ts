/**
 * Booster 6: Multi-Session Temporal Truth Modeling
 * 
 * Maintains rolling short-term and mid-term trends per user.
 * Compares new estimates against expected biological variability.
 * Smooths outliers conservatively without masking true deterioration.
 */

import { TemporalTrend, BoosterResult } from './types';

// Temporal windows
const SHORT_TERM_WINDOW_HOURS = 4;
const MID_TERM_WINDOW_HOURS = 24;
const MAX_SAMPLES_PER_WINDOW = 20;

// Expected biological variability by biomarker
const BIOLOGICAL_VARIABILITY = {
  HR: { normalStd: 8, maxDeviation: 25 },
  HRV_ms: { normalStd: 15, maxDeviation: 50 },
  RR: { normalStd: 3, maxDeviation: 8 },
  SpO2: { normalStd: 1, maxDeviation: 4 },
  SBP: { normalStd: 8, maxDeviation: 25 },
  DBP: { normalStd: 5, maxDeviation: 15 },
  Temperature: { normalStd: 0.3, maxDeviation: 1.5 },
  Glucose: { normalStd: 15, maxDeviation: 50 },
  Hb: { normalStd: 0.3, maxDeviation: 1.0 },
  HbA1C: { normalStd: 0.1, maxDeviation: 0.5 },
  Cholesterol: { normalStd: 10, maxDeviation: 30 },
  Bilirubin: { normalStd: 0.2, maxDeviation: 0.8 },
  Hydration: { normalStd: 3, maxDeviation: 10 }
};

interface TemporalSample {
  value: number;
  timestamp: Date;
  confidence: number;
}

// In-memory temporal store
const temporalStore: Map<string, Map<string, TemporalSample[]>> = new Map();

export class TemporalTruthModelingEngine {
  private userId: string;

  constructor(userId: string) {
    this.userId = userId;
    if (!temporalStore.has(userId)) {
      temporalStore.set(userId, new Map());
    }
  }

  /**
   * Get user's temporal data
   */
  private getUserData(): Map<string, TemporalSample[]> {
    return temporalStore.get(this.userId) || new Map();
  }

  /**
   * Add sample to temporal history
   */
  addSample(biomarker: string, value: number, confidence: number): void {
    const userData = this.getUserData();
    if (!userData.has(biomarker)) {
      userData.set(biomarker, []);
    }

    const samples = userData.get(biomarker)!;
    samples.push({
      value,
      timestamp: new Date(),
      confidence
    });

    // Limit samples
    if (samples.length > MAX_SAMPLES_PER_WINDOW * 2) {
      samples.shift();
    }
  }

  /**
   * Get samples within time window
   */
  getSamplesInWindow(biomarker: string, windowHours: number): TemporalSample[] {
    const userData = this.getUserData();
    const samples = userData.get(biomarker) || [];
    const cutoff = new Date(Date.now() - windowHours * 60 * 60 * 1000);

    return samples.filter(s => s.timestamp >= cutoff);
  }

  /**
   * Calculate trend statistics
   */
  calculateTrendStats(samples: TemporalSample[]): { mean: number; std: number; samples: number } {
    if (samples.length === 0) {
      return { mean: 0, std: 0, samples: 0 };
    }

    // Weight by confidence
    let weightedSum = 0;
    let totalWeight = 0;

    for (const sample of samples) {
      weightedSum += sample.value * sample.confidence;
      totalWeight += sample.confidence;
    }

    const mean = totalWeight > 0 ? weightedSum / totalWeight : samples[0].value;

    // Calculate weighted std
    let varianceSum = 0;
    for (const sample of samples) {
      varianceSum += sample.confidence * Math.pow(sample.value - mean, 2);
    }
    const std = totalWeight > 0 ? Math.sqrt(varianceSum / totalWeight) : 0;

    return { mean, std, samples: samples.length };
  }

  /**
   * Get temporal trend for biomarker
   */
  getTrend(biomarker: string, currentValue: number): TemporalTrend {
    const shortTermSamples = this.getSamplesInWindow(biomarker, SHORT_TERM_WINDOW_HOURS);
    const midTermSamples = this.getSamplesInWindow(biomarker, MID_TERM_WINDOW_HOURS);

    const shortTerm = this.calculateTrendStats(shortTermSamples);
    const midTerm = this.calculateTrendStats(midTermSamples);

    // Get expected variability
    const variability = BIOLOGICAL_VARIABILITY[biomarker as keyof typeof BIOLOGICAL_VARIABILITY] || 
      { normalStd: 10, maxDeviation: 30 };

    // Calculate expected range based on historical data and biological variability
    const baseMean = midTerm.samples > 0 ? midTerm.mean : currentValue;
    const expectedStd = Math.max(variability.normalStd, midTerm.std);

    const expectedRange = {
      min: baseMean - 2 * expectedStd,
      max: baseMean + 2 * expectedStd
    };

    // Determine if current value is an outlier
    const isOutlier = currentValue < expectedRange.min || currentValue > expectedRange.max;

    return {
      shortTerm,
      midTerm,
      expectedRange,
      isOutlier
    };
  }

  /**
   * Smooth outlier conservatively
   */
  smoothOutlier(
    biomarker: string,
    currentValue: number,
    trend: TemporalTrend
  ): { smoothedValue: number; wasSmoothed: boolean } {
    if (!trend.isOutlier || trend.midTerm.samples < 3) {
      return { smoothedValue: currentValue, wasSmoothed: false };
    }

    // Conservative smoothing: blend with trend mean
    // But preserve direction of change (don't mask deterioration)
    const direction = currentValue > trend.midTerm.mean ? 1 : -1;
    
    // Determine if this looks like true deterioration vs outlier
    const deviation = Math.abs(currentValue - trend.midTerm.mean);
    const variability = BIOLOGICAL_VARIABILITY[biomarker as keyof typeof BIOLOGICAL_VARIABILITY];
    
    if (variability && deviation > variability.maxDeviation) {
      // Likely true change or measurement error
      // Check if short-term trend supports this direction
      if (trend.shortTerm.samples >= 2) {
        const shortTermDirection = trend.shortTerm.mean > trend.midTerm.mean ? 1 : -1;
        if (shortTermDirection === direction) {
          // Short-term trend supports this direction - might be real change
          // Apply minimal smoothing
          const smoothedValue = currentValue * 0.8 + trend.shortTerm.mean * 0.2;
          return { smoothedValue, wasSmoothed: true };
        }
      }
      
      // Apply moderate smoothing for sudden outlier
      const smoothedValue = currentValue * 0.6 + trend.midTerm.mean * 0.4;
      return { smoothedValue, wasSmoothed: true };
    }

    return { smoothedValue: currentValue, wasSmoothed: false };
  }

  /**
   * Apply temporal truth modeling booster
   */
  apply(
    biomarkers: Record<string, { value: number; confidence: number }>
  ): BoosterResult {
    const warnings: string[] = [];
    const metadata: Record<string, any> = {
      trendsAnalyzed: {},
      outliersDetected: 0,
      outliersSmoothed: 0
    };

    let totalConfidenceModifier = 1.0;
    let biomarkerCount = 0;

    for (const [biomarker, data] of Object.entries(biomarkers)) {
      // Add current sample
      this.addSample(biomarker, data.value, data.confidence);

      // Get trend
      const trend = this.getTrend(biomarker, data.value);

      // Record trend info
      metadata.trendsAnalyzed[biomarker] = {
        shortTermMean: trend.shortTerm.mean,
        midTermMean: trend.midTerm.mean,
        expectedRange: trend.expectedRange,
        isOutlier: trend.isOutlier
      };

      if (trend.isOutlier) {
        metadata.outliersDetected++;
        
        const { wasSmoothed } = this.smoothOutlier(biomarker, data.value, trend);
        if (wasSmoothed) {
          metadata.outliersSmoothed++;
          warnings.push(`${biomarker}: value smoothed due to temporal outlier detection`);
        }

        // Reduce confidence for outliers
        totalConfidenceModifier -= 0.05;
      } else if (trend.midTerm.samples >= 3) {
        // Boost confidence for values consistent with trend
        totalConfidenceModifier += 0.02;
      }

      biomarkerCount++;
    }

    // Average the modifier
    const confidenceModifier = biomarkerCount > 0 
      ? Math.max(0.6, Math.min(1.15, totalConfidenceModifier / biomarkerCount * biomarkerCount))
      : 1.0;

    return {
      success: true,
      confidenceModifier,
      warnings,
      metadata
    };
  }

  /**
   * Get all trends for user
   */
  getAllTrends(): Record<string, TemporalTrend> {
    const userData = this.getUserData();
    const trends: Record<string, TemporalTrend> = {};

    for (const [biomarker, samples] of userData.entries()) {
      if (samples.length > 0) {
        const latestValue = samples[samples.length - 1].value;
        trends[biomarker] = this.getTrend(biomarker, latestValue);
      }
    }

    return trends;
  }

  /**
   * Reset temporal data
   */
  reset(): void {
    temporalStore.delete(this.userId);
    temporalStore.set(this.userId, new Map());
  }
}

// Factory function
export function createTemporalEngine(userId: string): TemporalTruthModelingEngine {
  return new TemporalTruthModelingEngine(userId);
}
