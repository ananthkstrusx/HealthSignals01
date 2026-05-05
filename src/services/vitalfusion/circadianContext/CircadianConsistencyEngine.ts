/**
 * Circadian Consistency Engine
 * 
 * SINGLE RESPONSIBILITY: Compute time-of-day consistency across sessions
 * 
 * This engine:
 * - Tracks time-of-day bin for each session
 * - Computes time-of-day consistency (statistical factor)
 * - Computes cross-time consistency (patterns in multiple bins)
 * - Provides confidence modulation factor
 * 
 * CRITICAL: 
 * - Does NOT infer sleep disorders or circadian disorders
 * - Does NOT provide behavioral or schedule guidance
 * - Only provides statistical consistency metrics
 * - Used for confidence modulation, NOT standalone metrics
 */

import type {
  TimeOfDayBin,
  CircadianSessionContext,
  CircadianConsistencyContext,
} from './types';

import {
  TIME_OF_DAY_RANGES,
  CIRCADIAN_MINIMUM_SESSIONS,
  CROSS_TIME_MINIMUM_BINS,
  CIRCADIAN_MODULATION_BOUNDS,
} from './types';

export class CircadianConsistencyEngine {
  /**
   * Get time-of-day bin from a Date object
   */
  getTimeOfDayBin(date: Date): TimeOfDayBin {
    const hour = date.getHours();
    
    if (hour >= TIME_OF_DAY_RANGES.morning.start && hour < TIME_OF_DAY_RANGES.afternoon.start) {
      return 'morning';
    }
    if (hour >= TIME_OF_DAY_RANGES.afternoon.start && hour < TIME_OF_DAY_RANGES.evening.start) {
      return 'afternoon';
    }
    if (hour >= TIME_OF_DAY_RANGES.evening.start && hour < TIME_OF_DAY_RANGES.night.start) {
      return 'evening';
    }
    return 'night';
  }

  /**
   * Create a circadian session context from timestamp
   */
  createSessionContext(timestamp: Date, sessionId: string): CircadianSessionContext {
    return {
      timeOfDayBin: this.getTimeOfDayBin(timestamp),
      hour: timestamp.getHours(),
      timestamp: timestamp.toISOString(),
      sessionId,
    };
  }

  /**
   * Compute circadian consistency context from session history
   */
  computeConsistencyContext(
    sessionHistory: CircadianSessionContext[],
    currentTimestamp: Date
  ): CircadianConsistencyContext {
    const currentBin = this.getTimeOfDayBin(currentTimestamp);
    const totalSessions = sessionHistory.length;

    // Initialize empty context
    if (totalSessions < CIRCADIAN_MINIMUM_SESSIONS) {
      return this.createInactiveContext(currentBin, totalSessions);
    }

    // Count sessions per bin
    const sessionsPerBin: Record<TimeOfDayBin, number> = {
      morning: 0,
      afternoon: 0,
      evening: 0,
      night: 0,
    };

    for (const session of sessionHistory) {
      sessionsPerBin[session.timeOfDayBin]++;
    }

    // Compute bin distribution (proportions)
    const binDistribution: Record<TimeOfDayBin, number> = {
      morning: sessionsPerBin.morning / totalSessions,
      afternoon: sessionsPerBin.afternoon / totalSessions,
      evening: sessionsPerBin.evening / totalSessions,
      night: sessionsPerBin.night / totalSessions,
    };

    // Compute time-of-day consistency score
    // High concentration in one bin = high consistency
    const timeOfDayConsistencyScore = this.computeConsistencyScore(binDistribution);

    // Check cross-time consistency
    const binsWithSessions = Object.values(sessionsPerBin).filter(count => count > 0).length;
    const crossTimeConsistency = binsWithSessions >= CROSS_TIME_MINIMUM_BINS;

    // Compute confidence modulation
    const { modulation, rationale } = this.computeConfidenceModulation(
      crossTimeConsistency,
      timeOfDayConsistencyScore,
      binsWithSessions
    );

    return {
      timeOfDayConsistencyScore,
      binDistribution,
      currentBin,
      crossTimeConsistency,
      sessionsPerBin,
      totalSessions,
      isActive: true,
      confidenceModulation: modulation,
      modulationRationale: rationale,
    };
  }

  /**
   * Compute consistency score from bin distribution
   * Uses entropy-based measure (lower entropy = higher consistency)
   */
  private computeConsistencyScore(distribution: Record<TimeOfDayBin, number>): number {
    // Shannon entropy (normalized)
    let entropy = 0;
    const bins: TimeOfDayBin[] = ['morning', 'afternoon', 'evening', 'night'];
    
    for (const bin of bins) {
      const p = distribution[bin];
      if (p > 0) {
        entropy -= p * Math.log2(p);
      }
    }

    // Maximum entropy is log2(4) = 2 (uniform distribution)
    // Normalize to 0-1 and invert (high entropy = low consistency)
    const maxEntropy = Math.log2(4);
    const normalizedEntropy = entropy / maxEntropy;
    
    return 1 - normalizedEntropy;
  }

  /**
   * Compute confidence modulation factor
   */
  private computeConfidenceModulation(
    crossTimeConsistency: boolean,
    consistencyScore: number,
    binsWithSessions: number
  ): { modulation: number; rationale: string } {
    // Cross-time consistency = patterns validated across time-of-day contexts
    if (crossTimeConsistency) {
      // More bins with sessions = stronger cross-time validation
      const binBonus = Math.min(0.1, (binsWithSessions - 1) * 0.03);
      const modulation = Math.min(CIRCADIAN_MODULATION_BOUNDS.max, 1.05 + binBonus);
      
      return {
        modulation,
        rationale: `Patterns observed across ${binsWithSessions} time-of-day contexts, increasing pattern reliability.`,
      };
    }

    // High consistency but only one bin = time-specific patterns
    if (consistencyScore > 0.8 && binsWithSessions === 1) {
      return {
        modulation: CIRCADIAN_MODULATION_BOUNDS.min,
        rationale: 'Patterns observed only at one time of day; may be context-specific.',
      };
    }

    // Moderate consistency
    if (consistencyScore > 0.6) {
      return {
        modulation: 0.95,
        rationale: 'Patterns interpreted in the context of when scans occur.',
      };
    }

    // Low consistency = varied scan times, neutral modulation
    return {
      modulation: CIRCADIAN_MODULATION_BOUNDS.neutral,
      rationale: 'Scan timing is varied; patterns interpreted without time-of-day adjustment.',
    };
  }

  /**
   * Create inactive context when not enough sessions
   */
  private createInactiveContext(
    currentBin: TimeOfDayBin,
    totalSessions: number
  ): CircadianConsistencyContext {
    const sessionsNeeded = CIRCADIAN_MINIMUM_SESSIONS - totalSessions;
    
    return {
      timeOfDayConsistencyScore: 0,
      binDistribution: { morning: 0, afternoon: 0, evening: 0, night: 0 },
      currentBin,
      crossTimeConsistency: false,
      sessionsPerBin: { morning: 0, afternoon: 0, evening: 0, night: 0 },
      totalSessions,
      isActive: false,
      confidenceModulation: 1.0,
      modulationRationale: `${sessionsNeeded} more session(s) needed for time-of-day context.`,
    };
  }

  /**
   * Get circadian strengthening factor for longitudinal engine
   * Applies to overall risk cue confidence
   */
  getCircadianStrengtheningFactor(context: CircadianConsistencyContext | null): number {
    if (!context || !context.isActive) {
      return 1.0;
    }
    
    return context.confidenceModulation;
  }
}

// Export singleton instance
export const circadianConsistencyEngine = new CircadianConsistencyEngine();
