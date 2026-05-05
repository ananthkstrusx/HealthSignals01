/**
 * Motor Baseline Signature Engine
 * id: neuro.fall_risk.baseline_motor_signature
 * 
 * Computes individual motor baseline signatures for each subject.
 * Uses append-only history (no deletion).
 * Requires minimum observations before baseline is valid.
 * 
 * CONSTRAINTS:
 * - individual_baseline_only (no population baselines)
 * - append_only_history (history cannot be modified)
 */

import type { MotorBaselineSignature, NeuroMotorDeviations } from './types';
import { FALL_RISK_GOVERNOR_IDS } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// CONSTANTS
// ═══════════════════════════════════════════════════════════════════════════

/** Minimum observations required to compute baseline */
const MIN_OBSERVATIONS = 5;

/** Maximum observations to use for baseline (prevents drift) */
const MAX_BASELINE_OBSERVATIONS = 10;

// ═══════════════════════════════════════════════════════════════════════════
// MOTOR BASELINE ENGINE
// ═══════════════════════════════════════════════════════════════════════════

export class MotorBaselineEngine {
  
  /**
   * Compute motor baseline from deviation history
   * Uses first N observations to establish baseline (prevents drift)
   */
  computeBaseline(history: NeuroMotorDeviations[]): MotorBaselineSignature | null {
    if (history.length < MIN_OBSERVATIONS) {
      console.log(`[${FALL_RISK_GOVERNOR_IDS.BASELINE_MOTOR_SIGNATURE}] Insufficient observations: ${history.length}/${MIN_OBSERVATIONS}`);
      return null;
    }
    
    // Use first N observations as baseline (not latest - prevents drift)
    const baselineWindow = history.slice(0, Math.min(MAX_BASELINE_OBSERVATIONS, history.length));
    
    const baseline: MotorBaselineSignature = {
      baselineGaitSpeed: this.average(baselineWindow.map(o => 1 - o.gaitVariabilityTrend)),
      baselineStepVariability: this.average(baselineWindow.map(o => o.stepAsymmetry)),
      baselineTurnLatency: this.average(baselineWindow.map(o => o.turnHesitation * 1000)), // Convert to ms
      baselineSitStandTime: this.average(baselineWindow.map(o => o.sitStandLatencyChange * 5)), // Convert to seconds
      baselinePosturalSway: this.average(baselineWindow.map(o => o.posturalSwayTrend * 10)), // Convert to cm
      sessionCount: baselineWindow.length,
      baselineConfidence: this.computeBaselineConfidence(baselineWindow),
      computedAt: new Date().toISOString(),
    };
    
    console.log(`[${FALL_RISK_GOVERNOR_IDS.BASELINE_MOTOR_SIGNATURE}] Baseline computed from ${baselineWindow.length} observations, confidence=${baseline.baselineConfidence.toFixed(2)}`);
    
    return baseline;
  }
  
  /**
   * Compute deviation from baseline for current observation
   */
  computeDeviation(
    current: NeuroMotorDeviations,
    baseline: MotorBaselineSignature
  ): number {
    // Compute normalized deviations for each signal
    const deviations = [
      Math.abs((1 - current.gaitVariabilityTrend) - baseline.baselineGaitSpeed) / Math.max(baseline.baselineGaitSpeed, 0.1),
      Math.abs(current.stepAsymmetry - baseline.baselineStepVariability) / Math.max(baseline.baselineStepVariability, 0.1),
      Math.abs(current.turnHesitation * 1000 - baseline.baselineTurnLatency) / Math.max(baseline.baselineTurnLatency, 100),
      Math.abs(current.sitStandLatencyChange * 5 - baseline.baselineSitStandTime) / Math.max(baseline.baselineSitStandTime, 1),
      Math.abs(current.posturalSwayTrend * 10 - baseline.baselinePosturalSway) / Math.max(baseline.baselinePosturalSway, 1),
    ];
    
    // Return average deviation
    return this.average(deviations);
  }
  
  /**
   * Check if baseline needs updating (e.g., after significant improvement)
   */
  shouldUpdateBaseline(
    current: NeuroMotorDeviations,
    baseline: MotorBaselineSignature,
    deviationHistory: NeuroMotorDeviations[]
  ): boolean {
    // Only update if we have significantly more observations
    // and current performance is consistently better
    if (deviationHistory.length < baseline.sessionCount * 2) {
      return false;
    }
    
    // Check if recent observations show consistent improvement
    const recentWindow = deviationHistory.slice(-MIN_OBSERVATIONS);
    const recentAvgDeviation = this.average(recentWindow.map(d => 
      (d.gaitVariabilityTrend + d.stepAsymmetry + d.turnHesitation) / 3
    ));
    
    // Update if recent deviation is significantly lower than baseline
    return recentAvgDeviation < 0.3 && baseline.baselineConfidence < 0.9;
  }
  
  /**
   * Compute average of array
   */
  private average(values: number[]): number {
    if (values.length === 0) return 0;
    return values.reduce((a, b) => a + b, 0) / values.length;
  }
  
  /**
   * Compute baseline confidence based on observation consistency
   */
  private computeBaselineConfidence(observations: NeuroMotorDeviations[]): number {
    if (observations.length < MIN_OBSERVATIONS) {
      return 0;
    }
    
    // Compute variance in observations
    const gaitVariances = observations.map(o => o.gaitVariabilityTrend);
    const variance = this.computeVariance(gaitVariances);
    
    // Lower variance = higher confidence
    // Also factor in number of observations
    const varianceConfidence = Math.max(0, 1 - variance * 2);
    const observationConfidence = Math.min(1, observations.length / MAX_BASELINE_OBSERVATIONS);
    
    return varianceConfidence * 0.6 + observationConfidence * 0.4;
  }
  
  /**
   * Compute variance of array
   */
  private computeVariance(values: number[]): number {
    if (values.length === 0) return 0;
    const mean = this.average(values);
    const squaredDiffs = values.map(v => Math.pow(v - mean, 2));
    return this.average(squaredDiffs);
  }
}
