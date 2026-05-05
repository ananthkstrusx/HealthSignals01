/**
 * Risk Band Computer
 * id: neuro.fall_risk.output
 * 
 * Computes risk bands: LOW, MODERATE, HIGH
 * 
 * CONSTRAINTS:
 * - no_numeric_probability (only bands, no percentages)
 * - no_diagnosis_language (screening only)
 */

import type {
  TemporalAccumulationState,
  NeuroMotorDeviations,
  MotorBaselineSignature,
  CameraSource,
  PhysiologySupportResult,
  NeuroFallRiskCue,
  FallRiskBand,
  FallRiskExplanation,
} from './types';
import { FALL_RISK_GOVERNOR_IDS } from './types';
import { getLongitudinalWeight } from './cameraRegistry';

// ═══════════════════════════════════════════════════════════════════════════
// RISK BAND THRESHOLDS
// ═══════════════════════════════════════════════════════════════════════════

const LOW_RISK_THRESHOLD = 0.3;
const MODERATE_RISK_THRESHOLD = 0.6;

// ═══════════════════════════════════════════════════════════════════════════
// RISK BAND COMPUTER
// ═══════════════════════════════════════════════════════════════════════════

export class RiskBandComputer {
  
  /**
   * Compute risk band from accumulated risk and signals
   */
  compute(
    accumulation: TemporalAccumulationState,
    deviations: NeuroMotorDeviations,
    baseline: MotorBaselineSignature | null,
    source: CameraSource,
    physiologySupport: PhysiologySupportResult | null
  ): NeuroFallRiskCue {
    // Get camera weighting
    const cameraWeight = getLongitudinalWeight(source);
    
    // Apply camera weighting to accumulated risk
    let weightedRisk = accumulation.accumulatedRisk * cameraWeight;
    
    // Apply optional physiology support boost
    if (physiologySupport && physiologySupport.used) {
      weightedRisk += physiologySupport.supportLevel;
    }
    
    // Clamp to 0-1
    weightedRisk = Math.min(1, Math.max(0, weightedRisk));
    
    // Determine risk band
    const riskBand = this.determineRiskBand(weightedRisk);
    
    // Compute confidence level
    const confidenceLevel = this.computeConfidence(
      accumulation,
      baseline,
      source,
      physiologySupport
    );
    
    // Determine direction of change
    const directionOfChange = this.computeDirection(accumulation);
    
    // Build explanation
    const explanation = this.buildExplanation(
      deviations,
      accumulation,
      physiologySupport
    );
    
    console.log(`[${FALL_RISK_GOVERNOR_IDS.OUTPUT}] Risk band: ${riskBand} (confidence=${confidenceLevel.toFixed(2)})`);
    console.log(`[${FALL_RISK_GOVERNOR_IDS.OUTPUT}] Direction: ${directionOfChange} over ${accumulation.observationWindowDays} days`);
    
    return {
      riskBand,
      confidenceLevel,
      timeWindowDays: accumulation.observationWindowDays,
      directionOfChange,
      cameraSource: source,
      explanation,
      suppressed: false,
      computedAt: new Date().toISOString(),
    };
  }
  
  /**
   * Determine risk band from weighted risk score
   */
  private determineRiskBand(weightedRisk: number): FallRiskBand {
    if (weightedRisk < LOW_RISK_THRESHOLD) {
      return 'LOW';
    } else if (weightedRisk < MODERATE_RISK_THRESHOLD) {
      return 'MODERATE';
    } else {
      return 'HIGH';
    }
  }
  
  /**
   * Compute confidence level
   */
  private computeConfidence(
    accumulation: TemporalAccumulationState,
    baseline: MotorBaselineSignature | null,
    source: CameraSource,
    physiologySupport: PhysiologySupportResult | null
  ): number {
    let confidence = 0.3; // Base confidence
    
    // More observation days = higher confidence
    const daysFactor = Math.min(0.3, accumulation.observationWindowDays / 30 * 0.3);
    confidence += daysFactor;
    
    // Having a baseline increases confidence
    if (baseline) {
      confidence += 0.15 * baseline.baselineConfidence;
    }
    
    // Camera type affects confidence
    const cameraWeight = getLongitudinalWeight(source);
    confidence *= cameraWeight;
    
    // Physiology support adds minor confidence
    if (physiologySupport && physiologySupport.used) {
      confidence += 0.05;
    }
    
    return Math.min(0.9, Math.max(0.1, confidence));
  }
  
  /**
   * Compute direction of change
   */
  private computeDirection(
    accumulation: TemporalAccumulationState
  ): 'improving' | 'stable' | 'declining' {
    // Use frequency trend as primary indicator
    if (accumulation.frequencyScore > 0.4) {
      return 'declining';
    } else if (accumulation.frequencyScore < 0.1 && accumulation.recoverySlowdownScore < 0.1) {
      return 'improving';
    }
    return 'stable';
  }
  
  /**
   * Build explanation for risk assessment
   */
  private buildExplanation(
    deviations: NeuroMotorDeviations,
    accumulation: TemporalAccumulationState,
    physiologySupport: PhysiologySupportResult | null
  ): FallRiskExplanation {
    // Get top contributors
    const contributors = [
      { signal: 'gait_variability', value: deviations.gaitVariabilityTrend },
      { signal: 'step_asymmetry', value: deviations.stepAsymmetry },
      { signal: 'postural_sway', value: deviations.posturalSwayTrend },
      { signal: 'turn_hesitation', value: deviations.turnHesitation },
      { signal: 'sit_stand_latency', value: deviations.sitStandLatencyChange },
      { signal: 'recovery_delay', value: deviations.recoveryDelayAfterImbalance },
      { signal: 'cognitive_motor_decoupling', value: deviations.cognitiveMotorDecoupling },
    ].sort((a, b) => b.value - a.value);
    
    const topContributors = contributors.slice(0, 3).map(c => ({
      signal: c.signal,
      contribution: c.value,
      direction: c.value > 0.3 ? 'increase' as const : 'decrease' as const,
    }));
    
    // Build temporal context
    const temporalContext = accumulation.observationWindowDays > 0
      ? `Based on ${accumulation.observationWindowDays} days of observations`
      : 'Insufficient temporal data';
    
    // Build confidence rationale
    let confidenceRationale = 'Assessment based on camera observations';
    if (accumulation.persistenceScore > 0.5) {
      confidenceRationale += ' with persistent patterns';
    }
    if (physiologySupport?.used) {
      confidenceRationale += ' and supporting physiological signals';
    }
    
    return {
      topContributors,
      temporalContext,
      physiologySupport: physiologySupport?.used ?? false,
      confidenceRationale,
    };
  }
  
  /**
   * Create suppressed output
   */
  createSuppressedOutput(reason: string, source: CameraSource): NeuroFallRiskCue {
    return {
      riskBand: 'LOW',
      confidenceLevel: 0,
      timeWindowDays: 0,
      directionOfChange: 'stable',
      cameraSource: source,
      explanation: {
        topContributors: [],
        temporalContext: 'Output suppressed',
        physiologySupport: false,
        confidenceRationale: `Suppressed: ${reason}`,
      },
      suppressed: true,
      suppressionReason: reason,
      computedAt: new Date().toISOString(),
    };
  }
}
