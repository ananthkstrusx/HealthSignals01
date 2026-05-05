/**
 * MODULE 6: Temporal & Circadian Governance
 * Enforces temporal stability and circadian priors for respiratory metrics
 */

import { TemporalRespiratoryOutput } from './types';

export class TemporalRespiratoryGovernance {
  // Circadian respiratory rate patterns (approximate)
  private readonly CIRCADIAN_RR_PATTERNS: Record<string, { mean: number; tolerance: number }> = {
    'early_morning': { mean: 14, tolerance: 3 }, // 4-7 AM
    'morning': { mean: 15, tolerance: 3 },       // 7-12 PM
    'afternoon': { mean: 16, tolerance: 3 },     // 12-5 PM
    'evening': { mean: 15, tolerance: 3 },       // 5-9 PM
    'night': { mean: 13, tolerance: 3 },         // 9 PM-12 AM
    'late_night': { mean: 12, tolerance: 3 }     // 12-4 AM
  };

  private recentReadings: Array<{
    rr: number;
    timestamp: number;
    confidence: number;
  }> = [];

  /**
   * Apply temporal and circadian governance to respiratory metrics
   */
  govern(
    estimatedRR: number,
    rrConfidence: number,
    timestamp: Date = new Date()
  ): TemporalRespiratoryOutput {
    // Add to recent readings
    this.addReading(estimatedRR, timestamp, rrConfidence);
    
    // Clean old readings
    this.cleanOldReadings(timestamp);
    
    // Compute temporal stability
    const temporalStabilityScore = this.computeTemporalStability(estimatedRR);
    
    // Get circadian alignment
    const circadianResult = this.computeCircadianAlignment(estimatedRR, timestamp);

    return {
      temporalStabilityScore,
      circadianAlignmentScore: circadianResult.score,
      expectedRRRange: circadianResult.expectedRange,
      deviationFromExpected: circadianResult.deviation
    };
  }

  /**
   * Add a new reading to the history
   */
  private addReading(rr: number, timestamp: Date, confidence: number): void {
    this.recentReadings.push({
      rr,
      timestamp: timestamp.getTime(),
      confidence
    });
  }

  /**
   * Clean readings older than 30 minutes
   */
  private cleanOldReadings(currentTime: Date): void {
    const thirtyMinutesAgo = currentTime.getTime() - 30 * 60 * 1000;
    this.recentReadings = this.recentReadings.filter(r => r.timestamp > thirtyMinutesAgo);
  }

  /**
   * Compute temporal stability based on recent readings
   */
  private computeTemporalStability(currentRR: number): number {
    if (this.recentReadings.length < 2) {
      return 0.7; // Default moderate stability
    }

    // Compute weighted mean of recent readings
    const weightedReadings = this.recentReadings.map((r, i) => ({
      value: r.rr,
      weight: r.confidence * (i + 1) / this.recentReadings.length // More recent = higher weight
    }));

    const totalWeight = weightedReadings.reduce((sum, r) => sum + r.weight, 0);
    const weightedMean = weightedReadings.reduce((sum, r) => sum + r.value * r.weight, 0) / totalWeight;

    // Compute deviation from weighted mean
    const deviation = Math.abs(currentRR - weightedMean);
    
    // Maximum expected deviation (physiologically)
    const maxDeviation = 5; // 5 breaths/min change is significant
    
    // Stability score
    return Math.max(0, 1 - deviation / maxDeviation);
  }

  /**
   * Compute circadian alignment score
   */
  private computeCircadianAlignment(rr: number, timestamp: Date): {
    score: number;
    expectedRange: { min: number; max: number };
    deviation: number;
  } {
    const timeOfDay = this.getTimeOfDay(timestamp);
    const pattern = this.CIRCADIAN_RR_PATTERNS[timeOfDay];

    const expectedRange = {
      min: pattern.mean - pattern.tolerance,
      max: pattern.mean + pattern.tolerance
    };

    // Compute deviation from expected mean
    const deviation = Math.abs(rr - pattern.mean);
    
    // Score based on how far outside tolerance
    let score: number;
    if (rr >= expectedRange.min && rr <= expectedRange.max) {
      // Within expected range
      score = 1 - (deviation / pattern.tolerance) * 0.2; // Small penalty for deviation from mean
    } else {
      // Outside expected range
      const outsideDeviation = Math.min(deviation - pattern.tolerance, pattern.tolerance * 2);
      score = 0.8 - (outsideDeviation / (pattern.tolerance * 2)) * 0.5;
    }

    return {
      score: Math.max(0, Math.min(1, score)),
      expectedRange,
      deviation
    };
  }

  /**
   * Determine time of day category
   */
  private getTimeOfDay(timestamp: Date): string {
    const hour = timestamp.getHours();
    
    if (hour >= 4 && hour < 7) return 'early_morning';
    if (hour >= 7 && hour < 12) return 'morning';
    if (hour >= 12 && hour < 17) return 'afternoon';
    if (hour >= 17 && hour < 21) return 'evening';
    if (hour >= 21 || hour < 0) return 'night';
    return 'late_night';
  }

  /**
   * Reset history (for testing or session reset)
   */
  reset(): void {
    this.recentReadings = [];
  }
}

export const temporalRespiratoryGovernance = new TemporalRespiratoryGovernance();
