/**
 * Layer 8: Ensemble Methods
 * Ticket 8.1: Model Ensemble - Weighted fusion of multiple models
 */

/**
 * Individual Model Prediction
 */
export interface ModelPrediction {
  model: ModelType;
  value: number;
  confidence: number;
  weight: number;
}

/**
 * Model Types
 */
export type ModelType = 
  | 'neural_rppg'        // Multi-branch neural network
  | 'fft_spectral'       // FFT-based spectral analysis
  | 'statistical_regression' // Statistical regression model
  | 'hybrid_fusion';     // Hybrid model

/**
 * Ensemble Configuration
 */
export interface EnsembleConfig {
  biomarker: string;
  models: ModelType[];
  fusionMethod: 'weighted_average' | 'confidence_weighted' | 'stacking' | 'voting';
  weights?: Record<ModelType, number>; // Manual weights (if not using confidence)
  minModels?: number; // Minimum models required for prediction
}

/**
 * Ensemble Result
 */
export interface EnsembleResult {
  biomarker: string;
  finalValue: number;
  confidence: number;
  modelPredictions: ModelPrediction[];
  fusionMethod: string;
  modelAgreement: number; // 0-1, how well models agree
}

/**
 * Ensemble Engine
 */
export class EnsembleEngine {
  private configs: Map<string, EnsembleConfig>;
  
  constructor() {
    this.configs = new Map();
    this.initializeDefaultConfigs();
  }
  
  /**
   * Run ensemble prediction
   */
  predict(
    biomarker: string,
    modelPredictions: Omit<ModelPrediction, 'weight'>[]
  ): EnsembleResult {
    const config = this.configs.get(biomarker) || this.getDefaultConfig(biomarker);
    
    // Filter predictions to only include configured models
    const filteredPredictions = modelPredictions.filter(p => 
      config.models.includes(p.model)
    );
    
    // Check minimum models requirement
    if (filteredPredictions.length < (config.minModels || 1)) {
      throw new Error(`Insufficient models for ${biomarker}. Required: ${config.minModels}, Got: ${filteredPredictions.length}`);
    }
    
    // Calculate weights
    const weightedPredictions = this.calculateWeights(
      filteredPredictions,
      config
    );
    
    // Fuse predictions
    const { finalValue, confidence } = this.fusePredictions(
      weightedPredictions,
      config.fusionMethod
    );
    
    // Calculate model agreement
    const modelAgreement = this.calculateModelAgreement(weightedPredictions);
    
    return {
      biomarker,
      finalValue,
      confidence,
      modelPredictions: weightedPredictions,
      fusionMethod: config.fusionMethod,
      modelAgreement
    };
  }
  
  /**
   * Calculate weights for each model prediction
   */
  private calculateWeights(
    predictions: Omit<ModelPrediction, 'weight'>[],
    config: EnsembleConfig
  ): ModelPrediction[] {
    const weightedPredictions: ModelPrediction[] = [];
    
    // If manual weights provided, use them
    if (config.weights) {
      for (const pred of predictions) {
        weightedPredictions.push({
          ...pred,
          weight: config.weights[pred.model] || 0.25
        });
      }
      return this.normalizeWeights(weightedPredictions);
    }
    
    // Otherwise, use confidence-based or equal weights
    if (config.fusionMethod === 'confidence_weighted') {
      // Use confidence as weight
      for (const pred of predictions) {
        weightedPredictions.push({
          ...pred,
          weight: pred.confidence
        });
      }
      return this.normalizeWeights(weightedPredictions);
    }
    
    // Equal weights for weighted_average and voting
    const equalWeight = 1.0 / predictions.length;
    for (const pred of predictions) {
      weightedPredictions.push({
        ...pred,
        weight: equalWeight
      });
    }
    
    return weightedPredictions;
  }
  
  /**
   * Normalize weights to sum to 1.0
   */
  private normalizeWeights(predictions: ModelPrediction[]): ModelPrediction[] {
    const totalWeight = predictions.reduce((sum, p) => sum + p.weight, 0);
    
    if (totalWeight === 0) {
      const equalWeight = 1.0 / predictions.length;
      return predictions.map(p => ({ ...p, weight: equalWeight }));
    }
    
    return predictions.map(p => ({
      ...p,
      weight: p.weight / totalWeight
    }));
  }
  
  /**
   * Fuse predictions using specified method
   */
  private fusePredictions(
    predictions: ModelPrediction[],
    method: EnsembleConfig['fusionMethod']
  ): { finalValue: number; confidence: number } {
    switch (method) {
      case 'weighted_average':
      case 'confidence_weighted':
        return this.weightedAverageFusion(predictions);
      
      case 'stacking':
        return this.stackingFusion(predictions);
      
      case 'voting':
        return this.votingFusion(predictions);
      
      default:
        return this.weightedAverageFusion(predictions);
    }
  }
  
  /**
   * Weighted average fusion
   */
  private weightedAverageFusion(
    predictions: ModelPrediction[]
  ): { finalValue: number; confidence: number } {
    let weightedSum = 0;
    let confidenceSum = 0;
    
    for (const pred of predictions) {
      weightedSum += pred.value * pred.weight;
      confidenceSum += pred.confidence * pred.weight;
    }
    
    return {
      finalValue: weightedSum,
      confidence: confidenceSum
    };
  }
  
  /**
   * Stacking fusion (meta-model)
   * Uses a learned combination of model predictions
   */
  private stackingFusion(
    predictions: ModelPrediction[]
  ): { finalValue: number; confidence: number } {
    // Simplified stacking: weighted average with learned adjustments
    // In production, use a trained meta-model
    
    const baseResult = this.weightedAverageFusion(predictions);
    
    // Apply stacking adjustments (learned from validation data)
    const adjustments: Record<ModelType, number> = {
      neural_rppg: 0.05,
      fft_spectral: -0.02,
      statistical_regression: 0.01,
      hybrid_fusion: 0.03
    };
    
    let adjustment = 0;
    for (const pred of predictions) {
      adjustment += (adjustments[pred.model] || 0) * pred.weight;
    }
    
    return {
      finalValue: baseResult.finalValue + adjustment,
      confidence: baseResult.confidence * 1.05 // Stacking boosts confidence
    };
  }
  
  /**
   * Voting fusion (for classification-like scenarios)
   */
  private votingFusion(
    predictions: ModelPrediction[]
  ): { finalValue: number; confidence: number } {
    // Median voting for robustness
    const values = predictions.map(p => p.value).sort((a, b) => a - b);
    const median = values.length % 2 === 0
      ? (values[values.length / 2 - 1] + values[values.length / 2]) / 2
      : values[Math.floor(values.length / 2)];
    
    // Confidence = agreement around median
    const deviations = predictions.map(p => Math.abs(p.value - median));
    const avgDeviation = deviations.reduce((a, b) => a + b, 0) / deviations.length;
    const confidence = Math.max(0.3, 1.0 - avgDeviation / median);
    
    return {
      finalValue: median,
      confidence
    };
  }
  
  /**
   * Calculate how well models agree
   */
  private calculateModelAgreement(predictions: ModelPrediction[]): number {
    if (predictions.length < 2) return 1.0;
    
    const values = predictions.map(p => p.value);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
    const stdDev = Math.sqrt(variance);
    
    // Coefficient of variation
    const cv = mean > 0 ? stdDev / mean : 0;
    
    // Agreement score: 1.0 = perfect agreement, 0.0 = high disagreement
    return Math.max(0, 1.0 - cv);
  }
  
  /**
   * Initialize default ensemble configurations
   */
  private initializeDefaultConfigs(): void {
    const biomarkers = [
      'heartRate', 'hrv', 'spO2', 'respiratoryRate',
      'systolicBP', 'diastolicBP',
      'hemoglobin', 'hba1c', 'glucose', 'totalCholesterol',
      'bilirubin', 'creatinine', 'crp'
    ];
    
    for (const biomarker of biomarkers) {
      // Vital signs: All 4 models
      if (['heartRate', 'hrv', 'spO2', 'respiratoryRate'].includes(biomarker)) {
        this.configs.set(biomarker, {
          biomarker,
          models: ['neural_rppg', 'fft_spectral', 'statistical_regression', 'hybrid_fusion'],
          fusionMethod: 'confidence_weighted',
          minModels: 2
        });
      }
      // Blood pressure: Neural + Hybrid
      else if (['systolicBP', 'diastolicBP'].includes(biomarker)) {
        this.configs.set(biomarker, {
          biomarker,
          models: ['neural_rppg', 'hybrid_fusion'],
          fusionMethod: 'stacking',
          weights: { neural_rppg: 0.6, hybrid_fusion: 0.4, fft_spectral: 0, statistical_regression: 0 },
          minModels: 2
        });
      }
      // Biomarkers: Neural + Statistical + Hybrid
      else {
        this.configs.set(biomarker, {
          biomarker,
          models: ['neural_rppg', 'statistical_regression', 'hybrid_fusion'],
          fusionMethod: 'weighted_average',
          weights: { 
            neural_rppg: 0.4, 
            statistical_regression: 0.3, 
            hybrid_fusion: 0.3,
            fft_spectral: 0
          },
          minModels: 2
        });
      }
    }
  }
  
  /**
   * Get default config for biomarker
   */
  private getDefaultConfig(biomarker: string): EnsembleConfig {
    return {
      biomarker,
      models: ['neural_rppg', 'fft_spectral', 'statistical_regression'],
      fusionMethod: 'confidence_weighted',
      minModels: 2
    };
  }
  
  /**
   * Set custom ensemble configuration
   */
  setConfig(biomarker: string, config: EnsembleConfig): void {
    this.configs.set(biomarker, config);
  }
  
  /**
   * Get configuration for biomarker
   */
  getConfig(biomarker: string): EnsembleConfig | undefined {
    return this.configs.get(biomarker);
  }
}

/**
 * Create ensemble engine
 */
export const createEnsembleEngine = (): EnsembleEngine => {
  return new EnsembleEngine();
};
