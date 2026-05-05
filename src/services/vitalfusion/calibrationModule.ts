/**
 * LF-006: Diagnostic Metrics & Calibration Toolkit
 * Implements ROC/PR curve generation, threshold calibration, and persistence
 */

export interface ROCPoint {
  threshold: number;
  fpr: number; // False Positive Rate
  tpr: number; // True Positive Rate (Sensitivity)
  tnr: number; // True Negative Rate (Specificity)
}

export interface PRPoint {
  threshold: number;
  precision: number;
  recall: number;
}

export interface CalibrationCurve {
  biomarker: string;
  rocCurve: ROCPoint[];
  prCurve: PRPoint[];
  optimalThreshold: number;
  auc: number; // Area Under ROC Curve
  aucPR: number; // Area Under PR Curve
  youdenIndex: number;
  sensitivity: number;
  specificity: number;
  calibratedAt: number;
}

export interface CalibrationMap {
  [biomarker: string]: CalibrationCurve;
}

export class CalibrationModule {
  private static readonly STORAGE_KEY = 'vitalfusion-calibration-maps';

  /**
   * Compute ROC curve for binary classification
   */
  static computeROCCurve(
    predictions: number[],
    actuals: number[],
    isAbnormalFunc: (value: number) => boolean
  ): ROCPoint[] {
    // Get unique thresholds from predictions
    const thresholds = [...new Set(predictions)].sort((a, b) => b - a);
    const rocPoints: ROCPoint[] = [];

    for (const threshold of thresholds) {
      let tp = 0, fp = 0, tn = 0, fn = 0;

      predictions.forEach((pred, i) => {
        const actual = actuals[i];
        const predictedAbnormal = pred >= threshold;
        const actualAbnormal = isAbnormalFunc(actual);

        if (actualAbnormal && predictedAbnormal) tp++;
        else if (!actualAbnormal && predictedAbnormal) fp++;
        else if (!actualAbnormal && !predictedAbnormal) tn++;
        else if (actualAbnormal && !predictedAbnormal) fn++;
      });

      const tpr = tp + fn > 0 ? tp / (tp + fn) : 0;
      const fpr = fp + tn > 0 ? fp / (fp + tn) : 0;
      const tnr = tn + fp > 0 ? tn / (tn + fp) : 0;

      rocPoints.push({ threshold, fpr, tpr, tnr });
    }

    return rocPoints;
  }

  /**
   * Compute Precision-Recall curve
   */
  static computePRCurve(
    predictions: number[],
    actuals: number[],
    isAbnormalFunc: (value: number) => boolean
  ): PRPoint[] {
    const thresholds = [...new Set(predictions)].sort((a, b) => b - a);
    const prPoints: PRPoint[] = [];

    for (const threshold of thresholds) {
      let tp = 0, fp = 0, fn = 0;

      predictions.forEach((pred, i) => {
        const actual = actuals[i];
        const predictedAbnormal = pred >= threshold;
        const actualAbnormal = isAbnormalFunc(actual);

        if (actualAbnormal && predictedAbnormal) tp++;
        else if (!actualAbnormal && predictedAbnormal) fp++;
        else if (actualAbnormal && !predictedAbnormal) fn++;
      });

      const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
      const recall = tp + fn > 0 ? tp / (tp + fn) : 0;

      prPoints.push({ threshold, precision, recall });
    }

    return prPoints;
  }

  /**
   * Calculate Area Under Curve using trapezoidal rule
   */
  static calculateAUC(points: { x: number; y: number }[]): number {
    if (points.length < 2) return 0;

    // Sort by x coordinate
    const sorted = [...points].sort((a, b) => a.x - b.x);
    let auc = 0;

    for (let i = 0; i < sorted.length - 1; i++) {
      const width = sorted[i + 1].x - sorted[i].x;
      const avgHeight = (sorted[i].y + sorted[i + 1].y) / 2;
      auc += width * avgHeight;
    }

    return auc;
  }

  /**
   * Find optimal threshold using Youden's Index (maximize sensitivity + specificity)
   */
  static findOptimalThreshold(rocCurve: ROCPoint[]): {
    threshold: number;
    youdenIndex: number;
    sensitivity: number;
    specificity: number;
  } {
    let bestThreshold = 0;
    let bestYouden = -Infinity;
    let bestSensitivity = 0;
    let bestSpecificity = 0;

    for (const point of rocCurve) {
      const youdenIndex = point.tpr + point.tnr - 1;
      
      // Prefer balanced performance with minimum 85% for both metrics
      if (youdenIndex > bestYouden && point.tpr >= 0.85 && point.tnr >= 0.85) {
        bestYouden = youdenIndex;
        bestThreshold = point.threshold;
        bestSensitivity = point.tpr;
        bestSpecificity = point.tnr;
      }
    }

    // If no threshold meets 85% requirement, use best available
    if (bestYouden === -Infinity && rocCurve.length > 0) {
      const sorted = [...rocCurve].sort((a, b) => {
        const youdenA = a.tpr + a.tnr - 1;
        const youdenB = b.tpr + b.tnr - 1;
        return youdenB - youdenA;
      });
      const best = sorted[0];
      bestThreshold = best.threshold;
      bestYouden = best.tpr + best.tnr - 1;
      bestSensitivity = best.tpr;
      bestSpecificity = best.tnr;
    }

    return {
      threshold: bestThreshold,
      youdenIndex: bestYouden,
      sensitivity: bestSensitivity,
      specificity: bestSpecificity
    };
  }

  /**
   * Generate complete calibration curve for a biomarker
   */
  static generateCalibrationCurve(
    biomarker: string,
    predictions: number[],
    actuals: number[],
    isAbnormalFunc: (value: number) => boolean
  ): CalibrationCurve {
    // Compute ROC curve
    const rocCurve = this.computeROCCurve(predictions, actuals, isAbnormalFunc);
    
    // Compute PR curve
    const prCurve = this.computePRCurve(predictions, actuals, isAbnormalFunc);
    
    // Calculate AUC for ROC
    const rocPoints = rocCurve.map(p => ({ x: p.fpr, y: p.tpr }));
    const auc = this.calculateAUC(rocPoints);
    
    // Calculate AUC for PR
    const prPoints = prCurve.map(p => ({ x: p.recall, y: p.precision }));
    const aucPR = this.calculateAUC(prPoints);
    
    // Find optimal threshold
    const optimal = this.findOptimalThreshold(rocCurve);

    return {
      biomarker,
      rocCurve,
      prCurve,
      optimalThreshold: optimal.threshold,
      auc,
      aucPR,
      youdenIndex: optimal.youdenIndex,
      sensitivity: optimal.sensitivity,
      specificity: optimal.specificity,
      calibratedAt: Date.now()
    };
  }

  /**
   * Persist calibration maps to localStorage
   */
  static async saveCalibrationMaps(maps: CalibrationMap): Promise<void> {
    try {
      const { encryptedMedicalStorage } = await import('../encryptedMedicalStorage');
      await encryptedMedicalStorage.setItem(this.STORAGE_KEY, maps, 'calibration');
      console.log('✅ Calibration maps saved successfully (encrypted)');
    } catch (error) {
      console.error('❌ Failed to save calibration maps:', error);
    }
  }

  /**
   * Load calibration maps from localStorage
   */
  static loadCalibrationMaps(): CalibrationMap {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch (error) {
      console.error('❌ Failed to load calibration maps:', error);
      return {};
    }
  }

  /**
   * Get optimal threshold for a biomarker
   */
  static getOptimalThreshold(biomarker: string): number | null {
    const maps = this.loadCalibrationMaps();
    return maps[biomarker]?.optimalThreshold ?? null;
  }

  /**
   * Check if calibration meets acceptance criteria
   * Acceptance: Sensitivity/Specificity imbalance < 20%
   */
  static meetsAcceptanceCriteria(calibration: CalibrationCurve): boolean {
    const imbalance = Math.abs(calibration.sensitivity - calibration.specificity);
    return imbalance < 0.20;
  }
}
