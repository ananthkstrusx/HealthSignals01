/**
 * Temporal Accumulation Engine
 * id: neuro.fall_risk.temporal_accumulation
 * 
 * Computes temporal risk accumulation based on:
 * - Persistence over time
 * - Increasing frequency
 * - Slowing recovery
 * 
 * CONSTRAINT: single_event_insufficient
 * A single event can NEVER trigger HIGH risk.
 */

import type { NeuroMotorDeviations, MotorBaselineSignature, TemporalAccumulationState } from './types';
import { FALL_RISK_GOVERNOR_IDS } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════

/** Minimum events required for any temporal accumulation */
const MIN_EVENTS_FOR_ACCUMULATION = 3;

/** Weight for persistence in accumulated risk */
const PERSISTENCE_WEIGHT = 0.4;

/** Weight for frequency in accumulated risk */
const FREQUENCY_WEIGHT = 0.35;

/** Weight for recovery slowdown in accumulated risk */
const RECOVERY_WEIGHT = 0.25;

/** Days to consider for observation window */
const DEFAULT_OBSERVATION_WINDOW_DAYS = 14;

// ═══════════════════════════════════════════════════════════════════════════
// TEMPORAL ACCUMULATION ENGINE
// ═══════════════════════════════════════════════════════════════════════════

export class TemporalAccumulationEngine {
  
  /**
   * Compute temporal accumulation state from deviation history
   */
  compute(
    deviationHistory: NeuroMotorDeviations[],
    baseline: MotorBaselineSignature | null
  ): TemporalAccumulationState {
    // Insufficient data - return zero accumulation
    if (deviationHistory.length < MIN_EVENTS_FOR_ACCUMULATION) {
      console.log(`[${FALL_RISK_GOVERNOR_IDS.TEMPORAL_ACCUMULATION}] Insufficient events: ${deviationHistory.length}/${MIN_EVENTS_FOR_ACCUMULATION}`);
      return {
        persistenceScore: 0,
        frequencyScore: 0,
        recoverySlowdownScore: 0,
        accumulatedRisk: 0,
        observationWindowDays: 0,
      };
    }
    
    const observationWindowDays = this.computeWindowDays(deviationHistory);
    
    // Compute individual scores
    const persistenceScore = this.computePersistence(deviationHistory);
    const frequencyScore = this.computeFrequencyTrend(deviationHistory);
    const recoverySlowdownScore = this.computeRecoverySlowdown(deviationHistory);
    
    // Weighted accumulation (persistence matters most)
    const accumulatedRisk = (
      persistenceScore * PERSISTENCE_WEIGHT +
      frequencyScore * FREQUENCY_WEIGHT +
      recoverySlowdownScore * RECOVERY_WEIGHT
    );
    
    console.log(`[${FALL_RISK_GOVERNOR_IDS.TEMPORAL_ACCUMULATION}] Accumulated: persistence=${persistenceScore.toFixed(2)}, frequency=${frequencyScore.toFixed(2)}, recovery=${recoverySlowdownScore.toFixed(2)}, total=${accumulatedRisk.toFixed(2)}`);
    
    return {
      persistenceScore,
      frequencyScore,
      recoverySlowdownScore,
      accumulatedRisk,
      observationWindowDays,
    };
  }
  
  /**
   * Compute persistence score: how long have deviations been present?
   * Higher score = deviations persist longer
   */
  private computePersistence(history: NeuroMotorDeviations[]): number {
    if (history.length < 2) return 0;
    
    // Define threshold for "elevated" deviation
    const ELEVATION_THRESHOLD = 0.3;
    
    // Count consecutive elevated observations from most recent
    let consecutiveElevated = 0;
    for (let i = history.length - 1; i >= 0; i--) {
      const deviation = history[i];
      const avgDeviation = (
        deviation.gaitVariabilityTrend +
        deviation.stepAsymmetry +
        deviation.posturalSwayTrend +
        deviation.turnHesitation
      ) / 4;
      
      if (avgDeviation > ELEVATION_THRESHOLD) {
        consecutiveElevated++;
      } else {
        break; // Stop at first non-elevated observation
      }
    }
    
    // Normalize: max persistence is 10 consecutive observations
    return Math.min(1, consecutiveElevated / 10);
  }
  
  /**
   * Compute frequency trend: are deviations occurring more often?
   * Higher score = deviations more frequent
   */
  private computeFrequencyTrend(history: NeuroMotorDeviations[]): number {
    if (history.length < 4) return 0;
    
    const midpoint = Math.floor(history.length / 2);
    const firstHalf = history.slice(0, midpoint);
    const secondHalf = history.slice(midpoint);
    
    // Count elevated events in each half
    const countElevated = (events: NeuroMotorDeviations[]): number => {
      return events.filter(e => {
        const avg = (e.gaitVariabilityTrend + e.stepAsymmetry + e.posturalSwayTrend) / 3;
        return avg > 0.3;
      }).length;
    };
    
    const firstHalfCount = countElevated(firstHalf);
    const secondHalfCount = countElevated(secondHalf);
    
    // Normalize by half size to get frequency
    const firstHalfFreq = firstHalfCount / firstHalf.length;
    const secondHalfFreq = secondHalfCount / secondHalf.length;
    
    // Frequency increase = higher score
    if (secondHalfFreq > firstHalfFreq) {
      return Math.min(1, (secondHalfFreq - firstHalfFreq) * 2);
    }
    
    return 0;
  }
  
  /**
   * Compute recovery slowdown: is recovery slowing down?
   * Higher score = recovery is slower
   */
  private computeRecoverySlowdown(history: NeuroMotorDeviations[]): number {
    if (history.length < 3) return 0;
    
    // Look at recovery delay signal trend
    const recoveryDelays = history.map(h => h.recoveryDelayAfterImbalance);
    
    // Compute trend (linear regression slope)
    const n = recoveryDelays.length;
    let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
    
    for (let i = 0; i < n; i++) {
      sumX += i;
      sumY += recoveryDelays[i];
      sumXY += i * recoveryDelays[i];
      sumX2 += i * i;
    }
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);
    
    // Positive slope = recovery slowing (worse)
    if (slope > 0) {
      // Normalize slope to 0-1 range
      return Math.min(1, slope * 5);
    }
    
    return 0;
  }
  
  /**
   * Compute observation window in days
   */
  private computeWindowDays(history: NeuroMotorDeviations[]): number {
    if (history.length < 2) return 0;
    
    const first = new Date(history[0].timestamp);
    const last = new Date(history[history.length - 1].timestamp);
    
    const diffMs = last.getTime() - first.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    
    return Math.round(diffDays);
  }
  
  /**
   * Check if single event can trigger risk (should always return false for HIGH)
   */
  isSingleEventSafe(history: NeuroMotorDeviations[], riskBand: string): boolean {
    // CONSTRAINT: Single event can NEVER trigger HIGH risk
    if (history.length === 1 && riskBand === 'HIGH') {
      console.warn(`[${FALL_RISK_GOVERNOR_IDS.TEMPORAL_ACCUMULATION}] BLOCKED: Single event cannot trigger HIGH risk`);
      return false;
    }
    return true;
  }
}
