/**
 * Module 4: Longitudinal Strengthening Engine (Digital Twin)
 * 
 * SINGLE RESPONSIBILITY: Learn personal baselines and track longitudinal patterns
 * 
 * This layer:
 * - Learns personal baseline after 5-10 sessions
 * - Computes deviation from baseline using multivariate distance
 * - Tracks slope and persistence of deviation
 * - Strengthens or weakens risk cues over time
 * 
 * CRITICAL: Does NOT modify raw feature extraction
 * Only operates on stored session-level features
 */

import type {
  FacialVideoFeatures,
  RPPGContext,
  LongitudinalState,
  PersonalBaseline,
  MultivariateDelta,
} from './types';
import type { CircadianSessionContext, CircadianConsistencyContext } from '../circadianContext/types';
import { CircadianConsistencyEngine } from '../circadianContext/CircadianConsistencyEngine';

interface SessionRecord {
  sessionId: string;
  timestamp: string;
  facialFeatures: FacialVideoFeatures;
  rppgContext: RPPGContext;
  /** Time-of-day bin for circadian tracking */
  timeOfDayBin?: 'morning' | 'afternoon' | 'evening' | 'night';
  /** Hour of day (0-23) */
  hour?: number;
}

/** Extended longitudinal state with circadian context */
export interface ExtendedLongitudinalState extends LongitudinalState {
  /** Circadian session history for time-of-day tracking */
  circadianSessions: CircadianSessionContext[];
  /** Computed circadian consistency (null until 3+ sessions) */
  circadianConsistency: CircadianConsistencyContext | null;
}

export class LongitudinalStrengtheningEngine {
  private static readonly SESSIONS_FOR_BASELINE = 5;
  private static readonly MAX_SESSIONS_FOR_BASELINE = 10;
  private static readonly DEVIATION_PERSISTENCE_WINDOW = 5; // sessions
  
  private circadianEngine: CircadianConsistencyEngine;
  
  constructor() {
    this.circadianEngine = new CircadianConsistencyEngine();
  }
  
  /**
   * Initialize longitudinal state for a new user
   */
  initializeState(): ExtendedLongitudinalState {
    return {
      personalBaseline: null,
      sessionCount: 0,
      lastSessionDate: null,
      trendDirection: 'insufficient_data',
      trendConfidence: 0,
      currentDeviation: null,
      deviationPersistence: 0,
      circadianSessions: [],
      circadianConsistency: null,
    };
  }
  
  /**
   * Update longitudinal state with a new session
   * Returns updated state (does not mutate input)
   */
  updateWithSession(
    currentState: LongitudinalState | ExtendedLongitudinalState,
    sessionHistory: SessionRecord[],
    newSession: { facialFeatures: FacialVideoFeatures; rppgContext: RPPGContext }
  ): ExtendedLongitudinalState {
    const updatedSessionCount = currentState.sessionCount + 1;
    const now = new Date();
    const nowIso = now.toISOString();
    
    // Create new session record with circadian info
    const timeOfDayBin = this.circadianEngine.getTimeOfDayBin(now);
    const newRecord: SessionRecord = {
      sessionId: `session-${updatedSessionCount}`,
      timestamp: nowIso,
      facialFeatures: newSession.facialFeatures,
      rppgContext: newSession.rppgContext,
      timeOfDayBin,
      hour: now.getHours(),
    };
    
    // Add to history
    const allSessions = [...sessionHistory, newRecord];
    
    // Update circadian session tracking
    const extendedState = currentState as ExtendedLongitudinalState;
    const circadianSessions = [
      ...(extendedState.circadianSessions || []),
      this.circadianEngine.createSessionContext(now, newRecord.sessionId),
    ];
    
    // Compute circadian consistency
    const circadianConsistency = this.circadianEngine.computeConsistencyContext(
      circadianSessions,
      now
    );
    
    // Compute or update baseline
    let personalBaseline = currentState.personalBaseline;
    if (
      updatedSessionCount >= LongitudinalStrengtheningEngine.SESSIONS_FOR_BASELINE &&
      !personalBaseline
    ) {
      personalBaseline = this.computeBaseline(allSessions);
    } else if (
      personalBaseline &&
      updatedSessionCount <= LongitudinalStrengtheningEngine.MAX_SESSIONS_FOR_BASELINE
    ) {
      // Refine baseline with additional sessions
      personalBaseline = this.refineBaseline(personalBaseline, allSessions);
    }
    
    // Compute deviation from baseline
    let currentDeviation: MultivariateDelta | null = null;
    if (personalBaseline) {
      currentDeviation = this.computeDeviation(
        newSession.facialFeatures,
        newSession.rppgContext,
        personalBaseline
      );
    }
    
    // Compute deviation persistence
    const deviationPersistence = this.computeDeviationPersistence(
      allSessions,
      personalBaseline
    );
    
    // Compute trend
    const { direction, confidence } = this.computeTrend(allSessions, personalBaseline);
    
    return {
      personalBaseline,
      sessionCount: updatedSessionCount,
      lastSessionDate: nowIso,
      trendDirection: direction,
      trendConfidence: confidence,
      currentDeviation,
      deviationPersistence,
      circadianSessions,
      circadianConsistency,
    };
  }
  
  /**
   * Get strengthening factor for risk cue confidence
   * Based on persistence and trajectory of deviation
   * Now includes circadian context modulation
   */
  getStrengtheningFactor(state: LongitudinalState | ExtendedLongitudinalState): number {
    if (!state.personalBaseline || state.sessionCount < LongitudinalStrengtheningEngine.SESSIONS_FOR_BASELINE) {
      return 1.0; // No strengthening without baseline
    }
    
    // Persistence increases confidence in risk cues
    const persistenceFactor = 1 + state.deviationPersistence * 0.3;
    
    // Consistent trend increases confidence
    const trendFactor = 1 + state.trendConfidence * 0.2;
    
    // Multimodal agreement (facial + rPPG) increases confidence
    const agreementFactor = state.currentDeviation 
      ? this.computeModalAgreement(state.currentDeviation)
      : 1.0;
    
    // Circadian context modulation (cross-time consistency boosts confidence)
    const extendedState = state as ExtendedLongitudinalState;
    const circadianFactor = this.circadianEngine.getCircadianStrengtheningFactor(
      extendedState.circadianConsistency || null
    );
    
    return Math.min(1.5, persistenceFactor * trendFactor * agreementFactor * circadianFactor);
  }
  
  /**
   * Get circadian consistency context for a user
   */
  getCircadianConsistency(state: LongitudinalState | ExtendedLongitudinalState): CircadianConsistencyContext | null {
    const extendedState = state as ExtendedLongitudinalState;
    return extendedState.circadianConsistency || null;
  }
  
  /**
   * Get weakening factor for risk cues
   * When signals are inconsistent or returning to baseline
   */
  getWeakeningFactor(state: LongitudinalState): number {
    if (!state.personalBaseline) {
      return 1.0;
    }
    
    // If deviation is decreasing (returning to baseline), weaken risk cues
    if (state.trendDirection === 'improving') {
      return Math.max(0.5, 1 - state.trendConfidence * 0.3);
    }
    
    // If signals are inconsistent, weaken confidence
    if (state.currentDeviation) {
      const consistency = 1 - Math.abs(
        state.currentDeviation.facialVideoDistance - state.currentDeviation.rppgDistance
      );
      if (consistency < 0.5) {
        return 0.8;
      }
    }
    
    return 1.0;
  }
  
  // ═══════════════════════════════════════════════════════════════════════
  // BASELINE COMPUTATION
  // ═══════════════════════════════════════════════════════════════════════
  
  private computeBaseline(sessions: SessionRecord[]): PersonalBaseline {
    // Use first N sessions to establish baseline
    const baselineSessions = sessions.slice(
      0,
      LongitudinalStrengtheningEngine.SESSIONS_FOR_BASELINE
    );
    
    // Compute averages for facial features
    const avgBlinkRate = this.average(baselineSessions.map(s => s.facialFeatures.blinkRate));
    const avgBlinkVariability = this.average(baselineSessions.map(s => s.facialFeatures.blinkVariability));
    const avgEyeOpenness = this.average(baselineSessions.map(s => s.facialFeatures.eyeOpenness));
    const avgFacialAsymmetry = this.average(baselineSessions.map(s => s.facialFeatures.facialAsymmetry));
    const avgTremor = this.average(baselineSessions.map(s => s.facialFeatures.tremor));
    
    // Compute averages for rPPG features
    const rppgSessions = baselineSessions.filter(s => s.rppgContext.dataSource === 'real_rppg');
    const avgHrvRmssd = rppgSessions.length > 0 
      ? this.average(rppgSessions.map(s => s.rppgContext.hrvRmssd))
      : 40;
    const avgHrvLfHf = rppgSessions.length > 0
      ? this.average(rppgSessions.map(s => s.rppgContext.hrvLfHf))
      : 1.0;
    const avgAutonomicBalance = rppgSessions.length > 0
      ? this.average(rppgSessions.map(s => s.rppgContext.autonomicBalance))
      : 1.0;
    
    // Compute baseline confidence based on data quality
    const faceConfidences = baselineSessions.map(s => s.facialFeatures.faceDetectionConfidence);
    const baselineConfidence = this.average(faceConfidences);
    
    return {
      avgBlinkRate,
      avgBlinkVariability,
      avgEyeOpenness,
      avgFacialAsymmetry,
      avgTremor,
      avgHrvRmssd,
      avgHrvLfHf,
      avgAutonomicBalance,
      sessionCountAtBaseline: baselineSessions.length,
      baselineConfidence,
      baselineComputedAt: new Date().toISOString(),
    };
  }
  
  private refineBaseline(
    currentBaseline: PersonalBaseline,
    allSessions: SessionRecord[]
  ): PersonalBaseline {
    // Exponentially weighted moving average to refine baseline
    const alpha = 0.2; // New session weight
    
    const latestSession = allSessions[allSessions.length - 1];
    
    return {
      ...currentBaseline,
      avgBlinkRate: this.ema(currentBaseline.avgBlinkRate, latestSession.facialFeatures.blinkRate, alpha),
      avgBlinkVariability: this.ema(currentBaseline.avgBlinkVariability, latestSession.facialFeatures.blinkVariability, alpha),
      avgEyeOpenness: this.ema(currentBaseline.avgEyeOpenness, latestSession.facialFeatures.eyeOpenness, alpha),
      avgFacialAsymmetry: this.ema(currentBaseline.avgFacialAsymmetry, latestSession.facialFeatures.facialAsymmetry, alpha),
      avgTremor: this.ema(currentBaseline.avgTremor, latestSession.facialFeatures.tremor, alpha),
      sessionCountAtBaseline: allSessions.length,
    };
  }
  
  // ═══════════════════════════════════════════════════════════════════════
  // DEVIATION COMPUTATION
  // ═══════════════════════════════════════════════════════════════════════
  
  private computeDeviation(
    facial: FacialVideoFeatures,
    rppg: RPPGContext,
    baseline: PersonalBaseline
  ): MultivariateDelta {
    // Facial video distance (normalized)
    const facialDeltas = [
      (facial.blinkRate - baseline.avgBlinkRate) / Math.max(baseline.avgBlinkRate, 1),
      (facial.blinkVariability - baseline.avgBlinkVariability) / Math.max(baseline.avgBlinkVariability, 0.1),
      (facial.eyeOpenness - baseline.avgEyeOpenness) / Math.max(baseline.avgEyeOpenness, 0.1),
      (facial.facialAsymmetry - baseline.avgFacialAsymmetry) / Math.max(baseline.avgFacialAsymmetry, 0.1),
      (facial.tremor - baseline.avgTremor) / Math.max(baseline.avgTremor, 0.1),
    ];
    const facialVideoDistance = Math.sqrt(
      facialDeltas.reduce((sum, d) => sum + d * d, 0) / facialDeltas.length
    );
    
    // rPPG distance
    let rppgDistance = 0;
    if (rppg.dataSource === 'real_rppg') {
      const rppgDeltas = [
        (rppg.hrvRmssd - baseline.avgHrvRmssd) / Math.max(baseline.avgHrvRmssd, 1),
        (rppg.hrvLfHf - baseline.avgHrvLfHf) / Math.max(baseline.avgHrvLfHf, 0.1),
        (rppg.autonomicBalance - baseline.avgAutonomicBalance) / Math.max(baseline.avgAutonomicBalance, 0.1),
      ];
      rppgDistance = Math.sqrt(
        rppgDeltas.reduce((sum, d) => sum + d * d, 0) / rppgDeltas.length
      );
    }
    
    // Fused distance
    const fusedDistance = (facialVideoDistance * 0.7 + rppgDistance * 0.3);
    
    // Identify most deviating features
    const deviatingFeatures: string[] = [];
    if (Math.abs(facialDeltas[0]) > 0.3) deviatingFeatures.push('blinkRate');
    if (Math.abs(facialDeltas[1]) > 0.3) deviatingFeatures.push('blinkVariability');
    if (Math.abs(facialDeltas[2]) > 0.3) deviatingFeatures.push('eyeOpenness');
    if (Math.abs(facialDeltas[3]) > 0.3) deviatingFeatures.push('facialAsymmetry');
    if (Math.abs(facialDeltas[4]) > 0.3) deviatingFeatures.push('tremor');
    
    // Z-score approximation
    const zScore = fusedDistance / 0.2; // Assuming 0.2 is typical variance
    
    return {
      facialVideoDistance,
      rppgDistance,
      fusedDistance,
      deviatingFeatures,
      zScore,
    };
  }
  
  private computeDeviationPersistence(
    sessions: SessionRecord[],
    baseline: PersonalBaseline | null
  ): number {
    if (!baseline || sessions.length < LongitudinalStrengtheningEngine.DEVIATION_PERSISTENCE_WINDOW) {
      return 0;
    }
    
    // Look at last N sessions
    const recentSessions = sessions.slice(-LongitudinalStrengtheningEngine.DEVIATION_PERSISTENCE_WINDOW);
    
    // Count sessions with significant deviation
    let deviatingCount = 0;
    for (const session of recentSessions) {
      const deviation = this.computeDeviation(
        session.facialFeatures,
        session.rppgContext,
        baseline
      );
      if (deviation.fusedDistance > 0.3) {
        deviatingCount++;
      }
    }
    
    return deviatingCount / recentSessions.length;
  }
  
  // ═══════════════════════════════════════════════════════════════════════
  // TREND COMPUTATION
  // ═══════════════════════════════════════════════════════════════════════
  
  private computeTrend(
    sessions: SessionRecord[],
    baseline: PersonalBaseline | null
  ): { direction: 'improving' | 'stable' | 'declining' | 'insufficient_data'; confidence: number } {
    if (!baseline || sessions.length < LongitudinalStrengtheningEngine.SESSIONS_FOR_BASELINE + 3) {
      return { direction: 'insufficient_data', confidence: 0 };
    }
    
    // Compute deviation for recent sessions
    const recentSessions = sessions.slice(-5);
    const deviations = recentSessions.map(s => 
      this.computeDeviation(s.facialFeatures, s.rppgContext, baseline).fusedDistance
    );
    
    // Linear regression for slope
    const n = deviations.length;
    const xMean = (n - 1) / 2;
    const yMean = deviations.reduce((a, b) => a + b, 0) / n;
    
    let numerator = 0;
    let denominator = 0;
    for (let i = 0; i < n; i++) {
      numerator += (i - xMean) * (deviations[i] - yMean);
      denominator += (i - xMean) * (i - xMean);
    }
    
    const slope = denominator > 0 ? numerator / denominator : 0;
    
    // Determine direction
    let direction: 'improving' | 'stable' | 'declining';
    if (slope < -0.02) {
      direction = 'improving'; // Deviation decreasing
    } else if (slope > 0.02) {
      direction = 'declining'; // Deviation increasing
    } else {
      direction = 'stable';
    }
    
    // Confidence based on R-squared
    let ssRes = 0;
    let ssTot = 0;
    for (let i = 0; i < n; i++) {
      const predicted = yMean + slope * (i - xMean);
      ssRes += Math.pow(deviations[i] - predicted, 2);
      ssTot += Math.pow(deviations[i] - yMean, 2);
    }
    const rSquared = ssTot > 0 ? 1 - ssRes / ssTot : 0;
    
    return { direction, confidence: Math.max(0, Math.min(1, rSquared)) };
  }
  
  private computeModalAgreement(deviation: MultivariateDelta): number {
    // Agreement between facial and rPPG deviations
    const diff = Math.abs(deviation.facialVideoDistance - deviation.rppgDistance);
    return Math.max(0.5, 1 - diff);
  }
  
  // ═══════════════════════════════════════════════════════════════════════
  // UTILITIES
  // ═══════════════════════════════════════════════════════════════════════
  
  private average(values: number[]): number {
    if (values.length === 0) return 0;
    return values.reduce((a, b) => a + b, 0) / values.length;
  }
  
  private ema(oldValue: number, newValue: number, alpha: number): number {
    return oldValue * (1 - alpha) + newValue * alpha;
  }
}
