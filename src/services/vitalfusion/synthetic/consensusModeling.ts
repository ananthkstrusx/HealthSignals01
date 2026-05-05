/**
 * Forecura VitalLynx - Module 8: Consensus Modeling
 * Trains 3-5 lightweight ensemble models for agreement-based confidence
 */

import { ConsensusModelConfig, ConsensusOutput } from './types';

const DEFAULT_CONFIG: ConsensusModelConfig = {
  ensembleSize: 5,
  agreementThreshold: 0.8,
  diversityRequirement: 0.3,
};

// Simulated lightweight model architectures
type ModelType = 'linear' | 'tree' | 'svm' | 'neural_small' | 'gradient_boost';

interface EnsembleMember {
  id: string;
  type: ModelType;
  weight: number;
  bias: number;
  noiseLevel: number;
}

export class ConsensusModeler {
  private config: ConsensusModelConfig;
  private ensemble: EnsembleMember[];

  constructor(config: Partial<ConsensusModelConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.ensemble = this.initializeEnsemble();
  }

  private initializeEnsemble(): EnsembleMember[] {
    const types: ModelType[] = ['linear', 'tree', 'svm', 'neural_small', 'gradient_boost'];
    const members: EnsembleMember[] = [];
    
    for (let i = 0; i < this.config.ensembleSize; i++) {
      members.push({
        id: `model_${i}`,
        type: types[i % types.length],
        weight: 0.8 + Math.random() * 0.4, // 0.8-1.2
        bias: (Math.random() - 0.5) * 0.1, // -0.05 to 0.05
        noiseLevel: 0.02 + Math.random() * 0.03, // 0.02-0.05
      });
    }
    
    return members;
  }

  predict(features: number[]): ConsensusOutput {
    const predictions = this.ensemble.map(model => 
      this.modelPredict(model, features)
    );
    
    const agreementScore = this.calculateAgreement(predictions);
    const consensusValue = this.calculateConsensus(predictions, agreementScore);
    const disagreementRegions = this.findDisagreementRegions(predictions);
    
    const modelContributions = this.ensemble.map((model, i) => ({
      modelId: model.id,
      weight: this.calculateModelWeight(agreementScore, predictions[i], consensusValue),
      prediction: predictions[i],
    }));
    
    return {
      predictions,
      agreementScore,
      consensusValue,
      disagreementRegions,
      modelContributions,
    };
  }

  private modelPredict(model: EnsembleMember, features: number[]): number {
    // Simulated model prediction based on type
    const featureMean = features.reduce((a, b) => a + b, 0) / features.length;
    const featureStd = Math.sqrt(
      features.reduce((sum, f) => sum + Math.pow(f - featureMean, 2), 0) / features.length
    );
    
    let basePrediction: number;
    
    switch (model.type) {
      case 'linear':
        basePrediction = featureMean * model.weight + model.bias;
        break;
      case 'tree':
        basePrediction = featureMean > 0.5 
          ? featureMean * 0.9 
          : featureMean * 1.1;
        basePrediction *= model.weight;
        break;
      case 'svm':
        basePrediction = Math.tanh(featureMean * model.weight) * 0.5 + 0.5;
        break;
      case 'neural_small':
        basePrediction = this.sigmoid(featureMean * model.weight + model.bias);
        break;
      case 'gradient_boost':
        basePrediction = featureMean * model.weight * (1 - featureStd * 0.1);
        break;
      default:
        basePrediction = featureMean;
    }
    
    // Add model-specific noise
    const noise = (Math.random() - 0.5) * 2 * model.noiseLevel;
    
    return Math.max(0, Math.min(1, basePrediction + noise));
  }

  private sigmoid(x: number): number {
    return 1 / (1 + Math.exp(-x));
  }

  private calculateAgreement(predictions: number[]): number {
    if (predictions.length < 2) return 1;
    
    const mean = predictions.reduce((a, b) => a + b, 0) / predictions.length;
    const variance = predictions.reduce((sum, p) => 
      sum + Math.pow(p - mean, 2), 0) / predictions.length;
    
    // Convert variance to agreement score (lower variance = higher agreement)
    const maxExpectedVariance = 0.1;
    const normalizedVariance = Math.min(1, variance / maxExpectedVariance);
    
    return 1 - normalizedVariance;
  }

  private calculateConsensus(predictions: number[], agreementScore: number): number {
    if (agreementScore >= this.config.agreementThreshold) {
      // High agreement: simple mean
      return predictions.reduce((a, b) => a + b, 0) / predictions.length;
    } else {
      // Lower agreement: weighted by proximity to median
      const sorted = [...predictions].sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)];
      
      let weightedSum = 0;
      let totalWeight = 0;
      
      predictions.forEach(p => {
        const distance = Math.abs(p - median);
        const weight = 1 / (1 + distance * 10);
        weightedSum += p * weight;
        totalWeight += weight;
      });
      
      return weightedSum / totalWeight;
    }
  }

  private findDisagreementRegions(predictions: number[]): 
    { start: number; end: number; variance: number }[] {
    // For time series predictions, identify regions of high variance
    // Here we simulate with feature-space regions
    const regions: { start: number; end: number; variance: number }[] = [];
    
    const sorted = [...predictions].sort((a, b) => a - b);
    const q1 = sorted[Math.floor(sorted.length * 0.25)];
    const q3 = sorted[Math.floor(sorted.length * 0.75)];
    const iqr = q3 - q1;
    
    // Check for outliers
    const outliers = predictions.filter(p => p < q1 - 1.5 * iqr || p > q3 + 1.5 * iqr);
    
    if (outliers.length > 0) {
      regions.push({
        start: Math.min(...outliers),
        end: Math.max(...outliers),
        variance: iqr,
      });
    }
    
    return regions;
  }

  private calculateModelWeight(
    agreementScore: number, 
    prediction: number, 
    consensus: number
  ): number {
    // Weight models based on their proximity to consensus
    const distance = Math.abs(prediction - consensus);
    const baseWeight = 1 / this.config.ensembleSize;
    
    // Adjust weight based on agreement and distance
    const distancePenalty = distance * (1 - agreementScore);
    
    return Math.max(0.1, baseWeight - distancePenalty);
  }

  /**
   * Train ensemble on new data (simulated)
   */
  trainOnData(features: number[][], labels: number[]): {
    trainedModels: number;
    avgError: number;
    diversityScore: number;
  } {
    // Simulate training metrics
    const predictions = features.map(f => this.predict(f).consensusValue);
    const errors = predictions.map((p, i) => Math.abs(p - labels[i]));
    const avgError = errors.reduce((a, b) => a + b, 0) / errors.length;
    
    // Calculate diversity (variance in predictions)
    const allPredictions = features.flatMap(f => 
      this.ensemble.map(m => this.modelPredict(m, f))
    );
    const mean = allPredictions.reduce((a, b) => a + b, 0) / allPredictions.length;
    const variance = allPredictions.reduce((s, p) => s + Math.pow(p - mean, 2), 0) / allPredictions.length;
    
    return {
      trainedModels: this.config.ensembleSize,
      avgError,
      diversityScore: Math.min(1, Math.sqrt(variance) / 0.2),
    };
  }

  getEnsembleInfo(): {
    size: number;
    types: string[];
    agreementThreshold: number;
  } {
    return {
      size: this.config.ensembleSize,
      types: this.ensemble.map(m => m.type),
      agreementThreshold: this.config.agreementThreshold,
    };
  }
}

export const consensusModeler = new ConsensusModeler();
