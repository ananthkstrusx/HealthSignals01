/**
 * MODULE 7: Confidence Integration
 * Combines all respiratory confidence components into unified adjustment factor
 */

import { RespiratoryConfidenceOutput } from './types';

export class RespiratoryConfidenceIntegrator {
  // Default weights for confidence components
  private readonly DEFAULT_WEIGHTS = {
    signalQuality: 0.20,
    rrConfidence: 0.25,
    effortStability: 0.15,
    rhythmStability: 0.15,
    cardiopulmonaryCoherence: 0.15,
    temporalCircadian: 0.10
  };

  /**
   * Integrate all confidence components into unified score
   */
  integrate(
    signalQuality: number,
    rrConfidence: number,
    effortIndex: number,
    rhythmStability: number,
    cardiopulmonaryCoherence: number,
    temporalStability: number,
    circadianAlignment: number,
    customWeights?: Partial<typeof this.DEFAULT_WEIGHTS>
  ): RespiratoryConfidenceOutput {
    const weights = { ...this.DEFAULT_WEIGHTS, ...customWeights };
    
    // Normalize weights
    const totalWeight = Object.values(weights).reduce((sum, w) => sum + w, 0);
    const normalizedWeights = Object.fromEntries(
      Object.entries(weights).map(([k, v]) => [k, v / totalWeight])
    ) as typeof this.DEFAULT_WEIGHTS;

    // Convert effort index to stability (lower effort = higher stability for normal breathing)
    const effortStability = 1 - Math.abs(effortIndex - 0.3); // Optimal effort around 0.3

    // Combine temporal and circadian
    const temporalCircadian = (temporalStability + circadianAlignment) / 2;

    // Compute weighted confidence
    const confidenceComponents = {
      signalQuality,
      rrConfidence,
      effortStability,
      rhythmStability,
      cardiopulmonaryCoherence,
      temporalCircadian
    };

    let unifiedConfidence = 0;
    for (const [key, value] of Object.entries(confidenceComponents)) {
      unifiedConfidence += value * normalizedWeights[key as keyof typeof normalizedWeights];
    }

    // Apply Bayesian-style calibration
    const calibratedConfidence = this.bayesianCalibrate(unifiedConfidence, confidenceComponents);

    return {
      unifiedConfidenceAdjustment: calibratedConfidence,
      componentWeights: normalizedWeights,
      confidenceBreakdown: {
        signalQuality,
        rrConfidence,
        effortStability,
        rhythmStability,
        cardiopulmonaryCoherence,
        temporalStability,
        circadianAlignment,
        temporalCircadian,
        rawUnified: unifiedConfidence,
        calibrated: calibratedConfidence
      }
    };
  }

  /**
   * Apply Bayesian-style calibration to confidence score
   * Accounts for component correlations and prevents overconfidence
   */
  private bayesianCalibrate(
    rawConfidence: number,
    components: Record<string, number>
  ): number {
    // Check for any very low components (weak link in chain)
    const minComponent = Math.min(...Object.values(components));
    
    // Penalize overall confidence if any component is very low
    let penalty = 0;
    if (minComponent < 0.3) {
      penalty = (0.3 - minComponent) * 0.5;
    }

    // Check for consistency across components
    const values = Object.values(components);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
    
    // High variance suggests inconsistent quality
    if (variance > 0.1) {
      penalty += Math.min(0.15, (variance - 0.1) * 0.5);
    }

    // Apply prior belief that screening tools have inherent uncertainty
    const priorUncertainty = 0.05;

    // Final calibrated confidence
    const calibrated = rawConfidence - penalty - priorUncertainty;

    return Math.max(0, Math.min(1, calibrated));
  }

  /**
   * Compute confidence adjustment factor for vitals enhancement
   * Returns a multiplier to apply to HR/HRV/SpO2 confidence
   */
  computeVitalsConfidenceAdjustment(
    unifiedRespiratoryConfidence: number,
    cardiopulmonaryCoherence: number
  ): number {
    // If respiratory confidence is high and coherence is good,
    // we can boost vitals confidence slightly
    if (unifiedRespiratoryConfidence > 0.7 && cardiopulmonaryCoherence > 0.7) {
      return 1.05 + (unifiedRespiratoryConfidence - 0.7) * 0.15;
    }
    
    // If respiratory data is unreliable, don't boost but also don't penalize
    if (unifiedRespiratoryConfidence < 0.5) {
      return 1.0;
    }

    // Normal case - slight boost based on coherence
    return 1.0 + cardiopulmonaryCoherence * 0.05;
  }
}

export const respiratoryConfidenceIntegrator = new RespiratoryConfidenceIntegrator();
