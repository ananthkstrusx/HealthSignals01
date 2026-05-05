/**
 * VitalFusion Ensemble Cross-Validation Weight Learner
 * 
 * Implements learned ensemble weights via k-fold cross-validation
 * Fixed or heuristic weighting is NOT permitted per governance spec
 * 
 * Layer 8 compliance: Ensemble weights must be learned via CV
 */

import { secureLog } from '@/utils/secureLogger';

/** Individual model prediction */
export interface ModelPrediction {
  modelId: string;
  modelName: string;
  prediction: number;
  confidence: number;
  processingTimeMs: number;
}

/** Training sample for weight learning */
export interface TrainingSample {
  predictions: ModelPrediction[];
  groundTruth: number;
  scanId: string;
  timestamp: string;
}

/** Learned ensemble weights */
export interface EnsembleWeights {
  weights: Record<string, number>;  // modelId -> weight
  learningMethod: 'cv_mse' | 'cv_mae' | 'bayesian';
  folds: number;
  validationError: number;
  trainedAt: string;
  sampleCount: number;
}

/** Per-model performance metrics */
export interface ModelPerformance {
  modelId: string;
  modelName: string;
  rmse: number;
  mae: number;
  mape: number;         // Mean Absolute Percentage Error
  correlation: number;
  sampleCount: number;
  weight: number;       // Assigned ensemble weight
}

/** Ensemble learning configuration */
export interface EnsembleLearningConfig {
  folds: number;                    // k in k-fold CV
  minSamplesRequired: number;       // Minimum samples before learning
  regularization: number;           // L2 regularization strength
  weightDecay: number;              // Decay for old weights
  updateFrequency: number;          // Re-learn every N samples
}

const DEFAULT_CONFIG: EnsembleLearningConfig = {
  folds: 5,
  minSamplesRequired: 20,
  regularization: 0.01,
  weightDecay: 0.995,
  updateFrequency: 10
};

// Storage for training samples and learned weights
const STORAGE_KEY_SAMPLES = 'vf_ensemble_training_samples';
const STORAGE_KEY_WEIGHTS = 'vf_ensemble_learned_weights';
const STORAGE_KEY_PERFORMANCE = 'vf_ensemble_model_performance';

/**
 * Get stored training samples
 */
function getTrainingSamples(): TrainingSample[] {
  const stored = localStorage.getItem(STORAGE_KEY_SAMPLES);
  return stored ? JSON.parse(stored) : [];
}

/**
 * Store training samples
 */
function storeTrainingSamples(samples: TrainingSample[]): void {
  // Keep last 500 samples
  const trimmed = samples.slice(-500);
  localStorage.setItem(STORAGE_KEY_SAMPLES, JSON.stringify(trimmed));
}

/**
 * Get learned weights
 */
export function getLearnedWeights(): EnsembleWeights | null {
  const stored = localStorage.getItem(STORAGE_KEY_WEIGHTS);
  return stored ? JSON.parse(stored) : null;
}

/**
 * Store learned weights
 */
function storeLearnedWeights(weights: EnsembleWeights): void {
  localStorage.setItem(STORAGE_KEY_WEIGHTS, JSON.stringify(weights));
}

/**
 * Get model performance metrics
 */
export function getModelPerformance(): ModelPerformance[] {
  const stored = localStorage.getItem(STORAGE_KEY_PERFORMANCE);
  return stored ? JSON.parse(stored) : [];
}

/**
 * Store model performance metrics
 */
function storeModelPerformance(performance: ModelPerformance[]): void {
  localStorage.setItem(STORAGE_KEY_PERFORMANCE, JSON.stringify(performance));
}

/**
 * Add a training sample (prediction + ground truth pair)
 */
export function addTrainingSample(
  predictions: ModelPrediction[],
  groundTruth: number,
  scanId: string
): void {
  const samples = getTrainingSamples();
  
  samples.push({
    predictions,
    groundTruth,
    scanId,
    timestamp: new Date().toISOString()
  });
  
  storeTrainingSamples(samples);
  
  secureLog.log('📊 VitalFusion Ensemble: Training sample added', {
    scanId,
    modelCount: predictions.length,
    groundTruth: groundTruth.toFixed(2),
    totalSamples: samples.length
  });
  
  // Check if we should re-learn weights
  const config = DEFAULT_CONFIG;
  if (samples.length >= config.minSamplesRequired &&
      samples.length % config.updateFrequency === 0) {
    learnWeights(config);
  }
}

/**
 * Shuffle array for CV
 */
function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Compute MSE for predictions
 */
function computeMSE(predictions: number[], actuals: number[]): number {
  if (predictions.length === 0) return Infinity;
  const mse = predictions.reduce((sum, pred, i) => {
    const error = pred - actuals[i];
    return sum + error * error;
  }, 0) / predictions.length;
  return mse;
}

/**
 * Optimize weights using gradient descent for a fold
 */
function optimizeWeightsForFold(
  trainSamples: TrainingSample[],
  modelIds: string[],
  config: EnsembleLearningConfig
): Record<string, number> {
  // Initialize equal weights
  let weights: Record<string, number> = {};
  modelIds.forEach(id => weights[id] = 1 / modelIds.length);
  
  const learningRate = 0.01;
  const iterations = 100;
  
  for (let iter = 0; iter < iterations; iter++) {
    // Compute gradients
    const gradients: Record<string, number> = {};
    modelIds.forEach(id => gradients[id] = 0);
    
    for (const sample of trainSamples) {
      // Weighted ensemble prediction
      let ensemblePred = 0;
      for (const pred of sample.predictions) {
        ensemblePred += (weights[pred.modelId] || 0) * pred.prediction;
      }
      
      // Error
      const error = ensemblePred - sample.groundTruth;
      
      // Gradient for each model
      for (const pred of sample.predictions) {
        gradients[pred.modelId] = 
          (gradients[pred.modelId] || 0) + 2 * error * pred.prediction;
      }
    }
    
    // Update weights with L2 regularization
    for (const id of modelIds) {
      const grad = gradients[id] / trainSamples.length;
      const regTerm = config.regularization * weights[id];
      weights[id] -= learningRate * (grad + regTerm);
    }
    
    // Project to simplex (weights sum to 1, non-negative)
    weights = projectToSimplex(weights);
  }
  
  return weights;
}

/**
 * Project weights to probability simplex
 */
function projectToSimplex(weights: Record<string, number>): Record<string, number> {
  // Ensure non-negative
  const clipped: Record<string, number> = {};
  let sum = 0;
  for (const [key, val] of Object.entries(weights)) {
    clipped[key] = Math.max(0, val);
    sum += clipped[key];
  }
  
  // Normalize to sum to 1
  if (sum > 0) {
    for (const key of Object.keys(clipped)) {
      clipped[key] /= sum;
    }
  }
  
  return clipped;
}

/**
 * Learn ensemble weights via k-fold cross-validation
 */
export function learnWeights(
  config: EnsembleLearningConfig = DEFAULT_CONFIG
): EnsembleWeights | null {
  const samples = getTrainingSamples();
  
  if (samples.length < config.minSamplesRequired) {
    secureLog.log('⚠️ VitalFusion Ensemble: Not enough samples for learning', {
      current: samples.length,
      required: config.minSamplesRequired
    });
    return null;
  }
  
  // Get all model IDs
  const modelIds = [...new Set(
    samples.flatMap(s => s.predictions.map(p => p.modelId))
  )];
  
  if (modelIds.length === 0) {
    return null;
  }
  
  // Shuffle samples
  const shuffled = shuffleArray(samples);
  const foldSize = Math.floor(shuffled.length / config.folds);
  
  // Collect weights from each fold
  const foldWeights: Record<string, number>[] = [];
  const foldErrors: number[] = [];
  
  for (let fold = 0; fold < config.folds; fold++) {
    const valStart = fold * foldSize;
    const valEnd = fold === config.folds - 1 ? shuffled.length : valStart + foldSize;
    
    const trainSamples = [
      ...shuffled.slice(0, valStart),
      ...shuffled.slice(valEnd)
    ];
    const valSamples = shuffled.slice(valStart, valEnd);
    
    // Learn weights on training fold
    const weights = optimizeWeightsForFold(trainSamples, modelIds, config);
    foldWeights.push(weights);
    
    // Evaluate on validation fold
    const predictions: number[] = [];
    const actuals: number[] = [];
    
    for (const sample of valSamples) {
      let ensemblePred = 0;
      for (const pred of sample.predictions) {
        ensemblePred += (weights[pred.modelId] || 0) * pred.prediction;
      }
      predictions.push(ensemblePred);
      actuals.push(sample.groundTruth);
    }
    
    const mse = computeMSE(predictions, actuals);
    foldErrors.push(mse);
  }
  
  // Average weights across folds
  const avgWeights: Record<string, number> = {};
  modelIds.forEach(id => avgWeights[id] = 0);
  
  for (const foldWeight of foldWeights) {
    for (const [id, weight] of Object.entries(foldWeight)) {
      avgWeights[id] += weight / config.folds;
    }
  }
  
  // Average validation error
  const avgError = foldErrors.reduce((a, b) => a + b, 0) / foldErrors.length;
  
  const learnedWeights: EnsembleWeights = {
    weights: avgWeights,
    learningMethod: 'cv_mse',
    folds: config.folds,
    validationError: avgError,
    trainedAt: new Date().toISOString(),
    sampleCount: samples.length
  };
  
  storeLearnedWeights(learnedWeights);
  
  // Update model performance metrics
  updateModelPerformance(samples, avgWeights);
  
  secureLog.log('✅ VitalFusion Ensemble: Weights learned via CV', {
    folds: config.folds,
    samples: samples.length,
    validationError: avgError.toFixed(4),
    weights: Object.entries(avgWeights)
      .map(([id, w]) => `${id}: ${w.toFixed(3)}`)
      .join(', ')
  });
  
  return learnedWeights;
}

/**
 * Update per-model performance metrics
 */
function updateModelPerformance(
  samples: TrainingSample[],
  weights: Record<string, number>
): void {
  const modelMetrics: Record<string, { errors: number[]; predictions: number[]; actuals: number[] }> = {};
  
  for (const sample of samples) {
    for (const pred of sample.predictions) {
      if (!modelMetrics[pred.modelId]) {
        modelMetrics[pred.modelId] = { errors: [], predictions: [], actuals: [] };
      }
      const error = pred.prediction - sample.groundTruth;
      modelMetrics[pred.modelId].errors.push(error);
      modelMetrics[pred.modelId].predictions.push(pred.prediction);
      modelMetrics[pred.modelId].actuals.push(sample.groundTruth);
    }
  }
  
  const performance: ModelPerformance[] = [];
  
  for (const [modelId, metrics] of Object.entries(modelMetrics)) {
    const n = metrics.errors.length;
    if (n === 0) continue;
    
    // RMSE
    const mse = metrics.errors.reduce((sum, e) => sum + e * e, 0) / n;
    const rmse = Math.sqrt(mse);
    
    // MAE
    const mae = metrics.errors.reduce((sum, e) => sum + Math.abs(e), 0) / n;
    
    // MAPE
    const mape = metrics.predictions.reduce((sum, pred, i) => {
      const actual = metrics.actuals[i];
      return sum + (actual !== 0 ? Math.abs((pred - actual) / actual) : 0);
    }, 0) / n * 100;
    
    // Correlation (simplified)
    const avgPred = metrics.predictions.reduce((a, b) => a + b, 0) / n;
    const avgActual = metrics.actuals.reduce((a, b) => a + b, 0) / n;
    let num = 0, denPred = 0, denActual = 0;
    for (let i = 0; i < n; i++) {
      const pDiff = metrics.predictions[i] - avgPred;
      const aDiff = metrics.actuals[i] - avgActual;
      num += pDiff * aDiff;
      denPred += pDiff * pDiff;
      denActual += aDiff * aDiff;
    }
    const correlation = denPred > 0 && denActual > 0 
      ? num / (Math.sqrt(denPred) * Math.sqrt(denActual))
      : 0;
    
    performance.push({
      modelId,
      modelName: modelId,  // Would be mapped in production
      rmse,
      mae,
      mape,
      correlation,
      sampleCount: n,
      weight: weights[modelId] || 0
    });
  }
  
  storeModelPerformance(performance);
}

/**
 * Apply learned ensemble weights to predictions
 */
export function applyLearnedEnsemble(
  predictions: ModelPrediction[]
): { ensemblePrediction: number; confidence: number; weightsUsed: Record<string, number> } {
  const learnedWeights = getLearnedWeights();
  
  if (!learnedWeights || Object.keys(learnedWeights.weights).length === 0) {
    // Fallback to equal weights (temporary until learned)
    const equalWeight = 1 / predictions.length;
    const ensemblePrediction = predictions.reduce(
      (sum, p) => sum + p.prediction * equalWeight, 0
    );
    const confidence = predictions.reduce(
      (sum, p) => sum + p.confidence * equalWeight, 0
    );
    
    return {
      ensemblePrediction,
      confidence,
      weightsUsed: Object.fromEntries(predictions.map(p => [p.modelId, equalWeight]))
    };
  }
  
  // Apply learned weights
  let ensemblePrediction = 0;
  let confidenceSum = 0;
  let weightSum = 0;
  
  for (const pred of predictions) {
    const weight = learnedWeights.weights[pred.modelId] || 0;
    ensemblePrediction += pred.prediction * weight;
    confidenceSum += pred.confidence * weight;
    weightSum += weight;
  }
  
  // Normalize if weights don't sum to 1 for these models
  if (weightSum > 0 && Math.abs(weightSum - 1) > 0.01) {
    ensemblePrediction /= weightSum;
    confidenceSum /= weightSum;
  }
  
  return {
    ensemblePrediction,
    confidence: confidenceSum,
    weightsUsed: learnedWeights.weights
  };
}

/**
 * Get ensemble learning summary
 */
export function getEnsembleSummary(): {
  hasLearnedWeights: boolean;
  sampleCount: number;
  modelCount: number;
  validationError: number | null;
  lastTrainedAt: string | null;
  modelPerformance: ModelPerformance[];
} {
  const weights = getLearnedWeights();
  const samples = getTrainingSamples();
  const performance = getModelPerformance();
  
  return {
    hasLearnedWeights: weights !== null,
    sampleCount: samples.length,
    modelCount: weights ? Object.keys(weights.weights).length : 0,
    validationError: weights?.validationError ?? null,
    lastTrainedAt: weights?.trainedAt ?? null,
    modelPerformance: performance
  };
}

/**
 * Reset ensemble learning (clear all data)
 */
export function resetEnsembleLearning(): void {
  localStorage.removeItem(STORAGE_KEY_SAMPLES);
  localStorage.removeItem(STORAGE_KEY_WEIGHTS);
  localStorage.removeItem(STORAGE_KEY_PERFORMANCE);
  
  secureLog.log('🗑️ VitalFusion Ensemble: Learning data reset');
}
