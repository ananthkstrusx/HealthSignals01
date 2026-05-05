/**
 * Forecura Vytalynx - Module 7: Confidence Engineering
 * Separate heads for prediction, epistemic & aleatoric uncertainty
 */

import { ConfidenceEngineConfig, ConfidenceOutput, ConfidenceBreakdownItem } from './types';

const DEFAULT_CONFIG: ConfidenceEngineConfig = {
  signalQualityWeight: 0.3,
  stabilityWeight: 0.25,
  uncertaintyWeight: 0.25,
  populationFitWeight: 0.2,
};

// Target: 90% confidence with proper calibration
const CONFIDENCE_TARGETS = {
  minimum: 50,
  target: 90,
  maximum: 98, // Never claim 100%
};

export class ConfidenceEngineer {
  private config: ConfidenceEngineConfig;

  constructor(config: Partial<ConfidenceEngineConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  compute(inputs: {
    signalQuality: {
      snr: number;
      motionArtifact: number;
      illuminationStability: number;
    };
    stability: {
      temporalConsistency: number;
      baselineDeviation: number;
    };
    modelOutputs: number[];
    demographicFit: {
      fitzpatrickType: number;
      ageGroup: string;
      representationScore: number;
    };
  }): ConfidenceOutput {
    // Calculate Signal Quality Index (SQI)
    const sqi = this.calculateSQI(inputs.signalQuality);
    
    // Calculate stability score
    const stabilityScore = this.calculateStabilityScore(inputs.stability);
    
    // Calculate epistemic uncertainty (model uncertainty)
    const epistemicUncertainty = this.calculateEpistemicUncertainty(inputs.modelOutputs);
    
    // Calculate aleatoric uncertainty (data uncertainty)
    const aleatoricUncertainty = this.calculateAleatoricUncertainty(
      inputs.signalQuality,
      inputs.stability
    );
    
    // Calculate population fit
    const populationFit = this.calculatePopulationFit(inputs.demographicFit);
    
    // Combine into final confidence
    const combinedUncertainty = 1 - (epistemicUncertainty + aleatoricUncertainty) / 2;
    
    const rawConfidence = 
      this.config.signalQualityWeight * sqi +
      this.config.stabilityWeight * stabilityScore +
      this.config.uncertaintyWeight * combinedUncertainty +
      this.config.populationFitWeight * populationFit;
    
    // Scale to percentage and apply bounds
    const finalConfidence = Math.min(
      CONFIDENCE_TARGETS.maximum,
      Math.max(CONFIDENCE_TARGETS.minimum, rawConfidence * 100)
    );
    
    // Generate breakdown for explainability
    const breakdown = this.generateBreakdown({
      sqi,
      stabilityScore,
      epistemicUncertainty,
      aleatoricUncertainty,
      populationFit,
    });
    
    return {
      finalConfidence,
      components: {
        signalQuality: sqi,
        stability: stabilityScore,
        epistemicUncertainty,
        aleatoricUncertainty,
        populationFit,
      },
      sqi,
      confidenceLevel: this.getConfidenceLevel(finalConfidence),
      breakdown,
    };
  }

  private calculateSQI(quality: {
    snr: number;
    motionArtifact: number;
    illuminationStability: number;
  }): number {
    // SNR contribution (normalized to 0-1, assuming max SNR of 30 dB)
    const snrScore = Math.min(1, quality.snr / 30);
    
    // Motion artifact penalty (lower is better)
    const motionScore = 1 - Math.min(1, quality.motionArtifact);
    
    // Illumination stability
    const illuminationScore = quality.illuminationStability;
    
    // Weighted combination
    return snrScore * 0.4 + motionScore * 0.35 + illuminationScore * 0.25;
  }

  private calculateStabilityScore(stability: {
    temporalConsistency: number;
    baselineDeviation: number;
  }): number {
    // Temporal consistency (0-1)
    const temporalScore = stability.temporalConsistency;
    
    // Baseline deviation penalty (normalized)
    const deviationPenalty = Math.min(1, stability.baselineDeviation / 0.5);
    const baselineScore = 1 - deviationPenalty;
    
    return temporalScore * 0.6 + baselineScore * 0.4;
  }

  private calculateEpistemicUncertainty(modelOutputs: number[]): number {
    if (modelOutputs.length < 2) return 0.5;
    
    // Calculate variance across ensemble predictions
    const mean = modelOutputs.reduce((a, b) => a + b, 0) / modelOutputs.length;
    const variance = modelOutputs.reduce((sum, val) => 
      sum + Math.pow(val - mean, 2), 0) / modelOutputs.length;
    
    // Normalize to 0-1 (assuming max reasonable variance)
    const normalizedVariance = Math.min(1, Math.sqrt(variance) / mean);
    
    return normalizedVariance;
  }

  private calculateAleatoricUncertainty(
    quality: { snr: number; motionArtifact: number; illuminationStability: number },
    stability: { temporalConsistency: number; baselineDeviation: number }
  ): number {
    // Data-inherent uncertainty from signal quality and stability
    const qualityUncertainty = 1 - this.calculateSQI(quality);
    const stabilityUncertainty = 1 - this.calculateStabilityScore(stability);
    
    return (qualityUncertainty + stabilityUncertainty) / 2;
  }

  private calculatePopulationFit(demographic: {
    fitzpatrickType: number;
    ageGroup: string;
    representationScore: number;
  }): number {
    // Representation in training data
    const representationFit = demographic.representationScore;
    
    // Skin tone calibration coverage (higher Fitzpatrick may have less data)
    const skinToneCalibration = this.getSkinToneCalibration(demographic.fitzpatrickType);
    
    // Age group representation
    const ageGroupFit = this.getAgeGroupFit(demographic.ageGroup);
    
    return representationFit * 0.4 + skinToneCalibration * 0.35 + ageGroupFit * 0.25;
  }

  private getSkinToneCalibration(fitzpatrickType: number): number {
    // Simulated calibration coverage by skin tone
    const coverage: Record<number, number> = {
      1: 0.95,
      2: 0.92,
      3: 0.88,
      4: 0.82,
      5: 0.75,
      6: 0.70,
    };
    return coverage[fitzpatrickType] || 0.8;
  }

  private getAgeGroupFit(ageGroup: string): number {
    const fits: Record<string, number> = {
      '18-30': 0.90,
      '31-45': 0.92,
      '46-60': 0.88,
      '61-75': 0.82,
      '75+': 0.75,
    };
    return fits[ageGroup] || 0.8;
  }

  private getConfidenceLevel(confidence: number): 'low' | 'moderate' | 'high' | 'very_high' {
    if (confidence < 60) return 'low';
    if (confidence < 75) return 'moderate';
    if (confidence < 85) return 'high';
    return 'very_high';
  }

  private generateBreakdown(components: {
    sqi: number;
    stabilityScore: number;
    epistemicUncertainty: number;
    aleatoricUncertainty: number;
    populationFit: number;
  }): ConfidenceBreakdownItem[] {
    const breakdown: ConfidenceBreakdownItem[] = [];
    
    breakdown.push({
      factor: 'Signal Quality Index',
      contribution: components.sqi * this.config.signalQualityWeight * 100,
      weight: this.config.signalQualityWeight,
      explanation: components.sqi > 0.8 
        ? 'Excellent signal quality with minimal noise'
        : components.sqi > 0.6
        ? 'Acceptable signal quality, some noise present'
        : 'Signal quality may affect accuracy',
    });
    
    breakdown.push({
      factor: 'Temporal Stability',
      contribution: components.stabilityScore * this.config.stabilityWeight * 100,
      weight: this.config.stabilityWeight,
      explanation: components.stabilityScore > 0.8
        ? 'Highly stable measurements over time'
        : 'Some variation in measurements detected',
    });
    
    breakdown.push({
      factor: 'Model Certainty',
      contribution: (1 - components.epistemicUncertainty) * this.config.uncertaintyWeight * 50,
      weight: this.config.uncertaintyWeight / 2,
      explanation: components.epistemicUncertainty < 0.2
        ? 'Model predictions are consistent'
        : 'Some model uncertainty present',
    });
    
    breakdown.push({
      factor: 'Data Quality',
      contribution: (1 - components.aleatoricUncertainty) * this.config.uncertaintyWeight * 50,
      weight: this.config.uncertaintyWeight / 2,
      explanation: components.aleatoricUncertainty < 0.2
        ? 'Data quality supports reliable estimation'
        : 'Data quality introduces some uncertainty',
    });
    
    breakdown.push({
      factor: 'Population Fit',
      contribution: components.populationFit * this.config.populationFitWeight * 100,
      weight: this.config.populationFitWeight,
      explanation: components.populationFit > 0.8
        ? 'Well-represented demographic in training data'
        : 'Limited representation may affect accuracy',
    });
    
    return breakdown;
  }

  /**
   * Calibrate confidence scores based on validation data
   */
  calibrate(predictions: number[], actuals: number[]): {
    calibrationError: number;
    reliabilityDiagram: { bin: number; avgPredicted: number; avgActual: number }[];
  } {
    // Expected Calibration Error (ECE)
    const bins = 10;
    const binWidth = 1 / bins;
    const reliabilityDiagram: { bin: number; avgPredicted: number; avgActual: number }[] = [];
    
    let ece = 0;
    
    for (let i = 0; i < bins; i++) {
      const lower = i * binWidth;
      const upper = (i + 1) * binWidth;
      
      const binIndices = predictions
        .map((p, idx) => ({ p, idx }))
        .filter(({ p }) => p >= lower && p < upper)
        .map(({ idx }) => idx);
      
      if (binIndices.length > 0) {
        const avgPredicted = binIndices.reduce((s, i) => s + predictions[i], 0) / binIndices.length;
        const avgActual = binIndices.reduce((s, i) => s + actuals[i], 0) / binIndices.length;
        
        reliabilityDiagram.push({
          bin: i,
          avgPredicted,
          avgActual,
        });
        
        ece += Math.abs(avgPredicted - avgActual) * (binIndices.length / predictions.length);
      }
    }
    
    return { calibrationError: ece, reliabilityDiagram };
  }
}

export const confidenceEngineer = new ConfidenceEngineer();
