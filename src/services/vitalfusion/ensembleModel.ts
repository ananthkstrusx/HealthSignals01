/**
 * LF-010: Ensemble & Stacking Layer
 * Combines NeuralNet + LightGBM-style + Ridge regression models
 */

export interface BaseModel {
  name: string;
  predict: (features: number[]) => number;
  train: (X: number[][], y: number[]) => void;
}

export interface EnsembleMetrics {
  baseModels: { [name: string]: number }; // Individual MAE
  ensemble: number; // Ensemble MAE
  improvement: number; // % improvement over best base model
}

/**
 * Simple Neural Network (1 hidden layer)
 */
export class SimpleNeuralNet implements BaseModel {
  name = 'NeuralNet';
  private weights1: number[][] = [];
  private weights2: number[] = [];
  private bias1: number[] = [];
  private bias2: number = 0;
  private hiddenSize = 32;

  predict(features: number[]): number {
    // Forward pass
    const hidden = this.relu(this.matmul(features, this.weights1, this.bias1));
    return this.dot(hidden, this.weights2) + this.bias2;
  }

  train(X: number[][], y: number[]): void {
    const inputSize = X[0].length;
    
    // Initialize weights with Xavier initialization
    this.weights1 = this.randomMatrix(inputSize, this.hiddenSize, inputSize);
    this.weights2 = this.randomArray(this.hiddenSize, this.hiddenSize);
    this.bias1 = new Array(this.hiddenSize).fill(0);
    this.bias2 = 0;

    // Simple gradient descent (simplified for demo)
    const lr = 0.001;
    const epochs = 10;

    for (let epoch = 0; epoch < epochs; epoch++) {
      X.forEach((x, i) => {
        const target = y[i];
        const pred = this.predict(x);
        const error = pred - target;

        // Simplified backprop (demo - not full implementation)
        this.bias2 -= lr * error;
      });
    }
  }

  private relu(arr: number[]): number[] {
    return arr.map(x => Math.max(0, x));
  }

  private matmul(vec: number[], mat: number[][], bias: number[]): number[] {
    const result = new Array(mat[0].length).fill(0);
    for (let j = 0; j < mat[0].length; j++) {
      for (let i = 0; i < vec.length; i++) {
        result[j] += vec[i] * mat[i][j];
      }
      result[j] += bias[j];
    }
    return result;
  }

  private dot(a: number[], b: number[]): number {
    return a.reduce((sum, val, i) => sum + val * b[i], 0);
  }

  private randomMatrix(rows: number, cols: number, fanIn: number): number[][] {
    const limit = Math.sqrt(6 / fanIn);
    return Array(rows).fill(0).map(() => 
      Array(cols).fill(0).map(() => (Math.random() * 2 - 1) * limit)
    );
  }

  private randomArray(size: number, fanIn: number): number[] {
    const limit = Math.sqrt(6 / fanIn);
    return Array(size).fill(0).map(() => (Math.random() * 2 - 1) * limit);
  }
}

/**
 * Gradient Boosting-style model (simplified)
 */
export class GradientBoostingModel implements BaseModel {
  name = 'GradientBoosting';
  private trees: { threshold: number; leftValue: number; rightValue: number; featureIdx: number }[] = [];
  private nTrees = 10;

  predict(features: number[]): number {
    let prediction = 0;
    for (const tree of this.trees) {
      prediction += features[tree.featureIdx] > tree.threshold 
        ? tree.rightValue 
        : tree.leftValue;
    }
    return prediction;
  }

  train(X: number[][], y: number[]): void {
    let residuals = [...y];

    for (let t = 0; t < this.nTrees; t++) {
      // Find best split for current residuals
      const split = this.findBestSplit(X, residuals);
      this.trees.push(split);

      // Update residuals
      residuals = residuals.map((r, i) => {
        const pred = X[i][split.featureIdx] > split.threshold 
          ? split.rightValue 
          : split.leftValue;
        return r - pred * 0.1; // Learning rate = 0.1
      });
    }
  }

  private findBestSplit(X: number[][], residuals: number[]): {
    threshold: number;
    leftValue: number;
    rightValue: number;
    featureIdx: number;
  } {
    let bestFeatureIdx = 0;
    let bestThreshold = 0;
    let bestLeftValue = 0;
    let bestRightValue = 0;
    let bestLoss = Infinity;

    // Try random features for efficiency
    const featureIndices = this.randomSample(X[0].length, Math.min(10, X[0].length));

    for (const featureIdx of featureIndices) {
      const values = X.map(x => x[featureIdx]);
      const sortedValues = [...new Set(values)].sort((a, b) => a - b);

      for (let i = 0; i < sortedValues.length - 1; i++) {
        const threshold = (sortedValues[i] + sortedValues[i + 1]) / 2;
        
        const leftIndices = X.map((x, i) => x[featureIdx] <= threshold ? i : -1).filter(i => i >= 0);
        const rightIndices = X.map((x, i) => x[featureIdx] > threshold ? i : -1).filter(i => i >= 0);

        if (leftIndices.length === 0 || rightIndices.length === 0) continue;

        const leftValue = leftIndices.reduce((sum, i) => sum + residuals[i], 0) / leftIndices.length;
        const rightValue = rightIndices.reduce((sum, i) => sum + residuals[i], 0) / rightIndices.length;

        const loss = leftIndices.reduce((sum, i) => sum + Math.pow(residuals[i] - leftValue, 2), 0) +
                     rightIndices.reduce((sum, i) => sum + Math.pow(residuals[i] - rightValue, 2), 0);

        if (loss < bestLoss) {
          bestLoss = loss;
          bestFeatureIdx = featureIdx;
          bestThreshold = threshold;
          bestLeftValue = leftValue;
          bestRightValue = rightValue;
        }
      }
    }

    return {
      threshold: bestThreshold,
      leftValue: bestLeftValue,
      rightValue: bestRightValue,
      featureIdx: bestFeatureIdx
    };
  }

  private randomSample(max: number, count: number): number[] {
    const indices = Array.from({ length: max }, (_, i) => i);
    for (let i = indices.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [indices[i], indices[j]] = [indices[j], indices[i]];
    }
    return indices.slice(0, count);
  }
}

/**
 * Ridge Regression (L2 regularized linear model)
 */
export class RidgeRegression implements BaseModel {
  name = 'Ridge';
  private weights: number[] = [];
  private bias: number = 0;
  private alpha = 1.0; // Regularization strength

  predict(features: number[]): number {
    return features.reduce((sum, f, i) => sum + f * this.weights[i], 0) + this.bias;
  }

  train(X: number[][], y: number[]): void {
    const n = X.length;
    const d = X[0].length;

    // Closed-form solution: w = (X^T X + αI)^(-1) X^T y
    // Simplified version using gradient descent for stability
    this.weights = new Array(d).fill(0);
    this.bias = 0;

    const lr = 0.001;
    const epochs = 100;

    for (let epoch = 0; epoch < epochs; epoch++) {
      const gradW = new Array(d).fill(0);
      let gradB = 0;

      for (let i = 0; i < n; i++) {
        const pred = this.predict(X[i]);
        const error = pred - y[i];

        for (let j = 0; j < d; j++) {
          gradW[j] += error * X[i][j] / n + this.alpha * this.weights[j] / n;
        }
        gradB += error / n;
      }

      for (let j = 0; j < d; j++) {
        this.weights[j] -= lr * gradW[j];
      }
      this.bias -= lr * gradB;
    }
  }
}

/**
 * Ensemble Model with Stacking
 */
export class EnsembleModel {
  private baseModels: BaseModel[] = [];
  private metaWeights: number[] = [];

  constructor() {
    this.baseModels = [
      new SimpleNeuralNet(),
      new GradientBoostingModel(),
      new RidgeRegression()
    ];
  }

  /**
   * Train ensemble with stacking
   */
  train(X: number[][], y: number[]): void {
    console.log('🎯 Training ensemble base models...');

    // Train each base model
    this.baseModels.forEach(model => {
      console.log(`  Training ${model.name}...`);
      model.train(X, y);
    });

    // Get base model predictions for meta-learner
    const basePredictions = X.map(x => 
      this.baseModels.map(model => model.predict(x))
    );

    // Train meta-learner (simple weighted average)
    this.trainMetaLearner(basePredictions, y);

    console.log('✅ Ensemble training complete');
  }

  /**
   * Train meta-learner to combine base models
   */
  private trainMetaLearner(basePredictions: number[][], y: number[]): void {
    const nModels = this.baseModels.length;
    this.metaWeights = new Array(nModels).fill(1 / nModels); // Initialize with equal weights

    // Optimize weights using gradient descent
    const lr = 0.01;
    const epochs = 50;

    for (let epoch = 0; epoch < epochs; epoch++) {
      const gradients = new Array(nModels).fill(0);

      basePredictions.forEach((preds, i) => {
        const ensemblePred = preds.reduce((sum, p, j) => sum + p * this.metaWeights[j], 0);
        const error = ensemblePred - y[i];

        preds.forEach((p, j) => {
          gradients[j] += error * p / basePredictions.length;
        });
      });

      // Update weights
      this.metaWeights = this.metaWeights.map((w, i) => w - lr * gradients[i]);

      // Normalize weights to sum to 1
      const sum = this.metaWeights.reduce((a, b) => a + Math.abs(b), 0);
      this.metaWeights = this.metaWeights.map(w => w / sum);
    }

    console.log('  Meta-learner weights:', this.metaWeights.map(w => w.toFixed(3)));
  }

  /**
   * Predict using ensemble
   */
  predict(features: number[]): number {
    const basePreds = this.baseModels.map(model => model.predict(features));
    return basePreds.reduce((sum, pred, i) => sum + pred * this.metaWeights[i], 0);
  }

  /**
   * Evaluate ensemble vs base models
   */
  evaluate(X: number[][], y: number[]): EnsembleMetrics {
    const baseMAEs: { [name: string]: number } = {};

    // Evaluate each base model
    this.baseModels.forEach(model => {
      const predictions = X.map(x => model.predict(x));
      const mae = predictions.reduce((sum, pred, i) => sum + Math.abs(pred - y[i]), 0) / y.length;
      baseMAEs[model.name] = mae;
    });

    // Evaluate ensemble
    const ensemblePreds = X.map(x => this.predict(x));
    const ensembleMAE = ensemblePreds.reduce((sum, pred, i) => sum + Math.abs(pred - y[i]), 0) / y.length;

    // Calculate improvement
    const bestBaseMAE = Math.min(...Object.values(baseMAEs));
    const improvement = ((bestBaseMAE - ensembleMAE) / bestBaseMAE) * 100;

    return {
      baseModels: baseMAEs,
      ensemble: ensembleMAE,
      improvement
    };
  }
}
