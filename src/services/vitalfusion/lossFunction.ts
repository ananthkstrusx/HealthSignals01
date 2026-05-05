/**
 * LF-007: Regression Metric Realignment & Huber Loss Integration
 * Configurable loss functions and comprehensive metric reporting
 */

export type LossType = 'mse' | 'mae' | 'huber';

export interface RegressionMetrics {
  mse: number;
  rmse: number;
  mae: number;
  r2: number;
  mape: number; // Mean Absolute Percentage Error
  huberLoss?: number;
}

export class LossFunction {
  /**
   * Mean Squared Error
   */
  static mse(predictions: number[], actuals: number[]): number {
    let sumSquaredError = 0;
    predictions.forEach((pred, i) => {
      const error = pred - actuals[i];
      sumSquaredError += error * error;
    });
    return sumSquaredError / predictions.length;
  }

  /**
   * Root Mean Squared Error
   */
  static rmse(predictions: number[], actuals: number[]): number {
    return Math.sqrt(this.mse(predictions, actuals));
  }

  /**
   * Mean Absolute Error
   */
  static mae(predictions: number[], actuals: number[]): number {
    let sumAbsError = 0;
    predictions.forEach((pred, i) => {
      sumAbsError += Math.abs(pred - actuals[i]);
    });
    return sumAbsError / predictions.length;
  }

  /**
   * Huber Loss (robust to outliers)
   * @param delta - threshold for switching between squared and linear loss
   */
  static huber(predictions: number[], actuals: number[], delta: number = 1.0): number {
    let totalLoss = 0;
    
    predictions.forEach((pred, i) => {
      const error = Math.abs(pred - actuals[i]);
      
      if (error <= delta) {
        // Quadratic for small errors
        totalLoss += 0.5 * error * error;
      } else {
        // Linear for large errors (robust to outliers)
        totalLoss += delta * (error - 0.5 * delta);
      }
    });
    
    return totalLoss / predictions.length;
  }

  /**
   * R-squared coefficient of determination
   */
  static r2(predictions: number[], actuals: number[]): number {
    const meanActual = actuals.reduce((a, b) => a + b, 0) / actuals.length;
    
    let sumSquaredResidual = 0;
    let sumSquaredTotal = 0;
    
    predictions.forEach((pred, i) => {
      sumSquaredResidual += Math.pow(actuals[i] - pred, 2);
      sumSquaredTotal += Math.pow(actuals[i] - meanActual, 2);
    });
    
    return 1 - (sumSquaredResidual / Math.max(sumSquaredTotal, 0.001));
  }

  /**
   * Mean Absolute Percentage Error
   */
  static mape(predictions: number[], actuals: number[]): number {
    let sumPercentError = 0;
    let validCount = 0;
    
    predictions.forEach((pred, i) => {
      if (actuals[i] !== 0) {
        sumPercentError += Math.abs((actuals[i] - pred) / actuals[i]);
        validCount++;
      }
    });
    
    return validCount > 0 ? (sumPercentError / validCount) * 100 : 0;
  }

  /**
   * Compute all regression metrics
   */
  static computeAllMetrics(
    predictions: number[],
    actuals: number[],
    delta: number = 1.0
  ): RegressionMetrics {
    return {
      mse: this.mse(predictions, actuals),
      rmse: this.rmse(predictions, actuals),
      mae: this.mae(predictions, actuals),
      r2: this.r2(predictions, actuals),
      mape: this.mape(predictions, actuals),
      huberLoss: this.huber(predictions, actuals, delta)
    };
  }

  /**
   * Get loss value based on type
   */
  static getLoss(
    predictions: number[],
    actuals: number[],
    lossType: LossType,
    delta: number = 1.0
  ): number {
    switch (lossType) {
      case 'mse':
        return this.mse(predictions, actuals);
      case 'mae':
        return this.mae(predictions, actuals);
      case 'huber':
        return this.huber(predictions, actuals, delta);
      default:
        return this.mse(predictions, actuals);
    }
  }

  /**
   * Format metrics for logging
   */
  static formatMetrics(metrics: RegressionMetrics): string {
    return [
      `RMSE: ${metrics.rmse.toFixed(4)}`,
      `MAE: ${metrics.mae.toFixed(4)}`,
      `R²: ${metrics.r2.toFixed(4)}`,
      `MAPE: ${metrics.mape.toFixed(2)}%`,
      metrics.huberLoss ? `Huber: ${metrics.huberLoss.toFixed(4)}` : null
    ]
      .filter(Boolean)
      .join(' | ');
  }
}
