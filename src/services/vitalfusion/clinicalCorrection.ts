/**
 * LF-011: Post-hoc Clinical Correction Node
 * Applies physiological bounds and plausibility checks to predictions
 */

export interface PhysiologicalBounds {
  min: number;
  max: number;
  unit: string;
  criticalLow: number; // Below this is life-threatening
  criticalHigh: number; // Above this is life-threatening
}

export interface CorrectedPrediction {
  original: number;
  corrected: number;
  bounded: boolean;
  plausible: boolean;
  warning?: string;
  severity?: 'normal' | 'borderline' | 'abnormal' | 'critical';
}

export class ClinicalCorrection {
  // Physiological bounds for each biomarker
  private static readonly BOUNDS: { [biomarker: string]: PhysiologicalBounds } = {
    glucose: {
      min: 40,
      max: 400,
      unit: 'mg/dL',
      criticalLow: 54,
      criticalHigh: 300
    },
    hba1c: {
      min: 4.0,
      max: 15.0,
      unit: '%',
      criticalLow: 4.5,
      criticalHigh: 10.0
    },
    hemoglobin: {
      min: 6.0,
      max: 20.0,
      unit: 'g/dL',
      criticalLow: 7.0,
      criticalHigh: 18.0
    },
    cholesterol: {
      min: 100,
      max: 400,
      unit: 'mg/dL',
      criticalLow: 120,
      criticalHigh: 350
    },
    sodium: {
      min: 120,
      max: 160,
      unit: 'mEq/L',
      criticalLow: 125,
      criticalHigh: 155
    },
    potassium: {
      min: 2.5,
      max: 7.0,
      unit: 'mEq/L',
      criticalLow: 3.0,
      criticalHigh: 6.0
    },
    creatinine: {
      min: 0.3,
      max: 5.0,
      unit: 'mg/dL',
      criticalLow: 0.5,
      criticalHigh: 4.0
    },
    urea: {
      min: 5,
      max: 100,
      unit: 'mg/dL',
      criticalLow: 7,
      criticalHigh: 80
    },
    crp: {
      min: 0,
      max: 50,
      unit: 'mg/L',
      criticalLow: 0,
      criticalHigh: 30
    }
  };

  /**
   * Apply clinical correction to a prediction
   */
  static correct(biomarker: string, prediction: number): CorrectedPrediction {
    const bounds = this.BOUNDS[biomarker];
    
    if (!bounds) {
      console.warn(`⚠️  No bounds defined for biomarker: ${biomarker}`);
      return {
        original: prediction,
        corrected: prediction,
        bounded: false,
        plausible: false,
        warning: 'Unknown biomarker - no bounds available'
      };
    }

    // Check if prediction is within physiological range
    let corrected = prediction;
    let bounded = false;

    if (prediction < bounds.min) {
      corrected = bounds.min;
      bounded = true;
    } else if (prediction > bounds.max) {
      corrected = bounds.max;
      bounded = true;
    }

    // Determine plausibility
    const plausible = prediction >= bounds.min && prediction <= bounds.max;

    // Determine severity
    let severity: 'normal' | 'borderline' | 'abnormal' | 'critical' = 'normal';
    let warning: string | undefined;

    if (corrected <= bounds.criticalLow) {
      severity = 'critical';
      warning = `Critically low ${biomarker} level`;
    } else if (corrected >= bounds.criticalHigh) {
      severity = 'critical';
      warning = `Critically high ${biomarker} level`;
    } else if (this.isAbnormal(biomarker, corrected)) {
      severity = 'abnormal';
      warning = `Abnormal ${biomarker} level`;
    } else if (this.isBorderline(biomarker, corrected)) {
      severity = 'borderline';
      warning = `Borderline ${biomarker} level`;
    }

    return {
      original: prediction,
      corrected,
      bounded,
      plausible,
      warning,
      severity
    };
  }

  /**
   * Check if value is abnormal for biomarker
   */
  private static isAbnormal(biomarker: string, value: number): boolean {
    switch (biomarker) {
      case 'glucose':
        return value > 125 || value < 70;
      case 'hba1c':
        return value > 6.5;
      case 'hemoglobin':
        return value < 11.5 || value > 18;
      case 'cholesterol':
        return value > 240;
      case 'sodium':
        return value < 135 || value > 145;
      case 'potassium':
        return value < 3.5 || value > 5.0;
      case 'creatinine':
        return value > 1.3;
      case 'urea':
        return value > 25;
      case 'crp':
        return value > 10;
      default:
        return false;
    }
  }

  /**
   * Check if value is borderline
   */
  private static isBorderline(biomarker: string, value: number): boolean {
    switch (biomarker) {
      case 'glucose':
        return value >= 100 && value <= 125;
      case 'hba1c':
        return value >= 5.7 && value < 6.5;
      case 'cholesterol':
        return value >= 200 && value < 240;
      case 'sodium':
        return (value >= 132 && value < 135) || (value > 145 && value <= 148);
      case 'potassium':
        return (value >= 3.3 && value < 3.5) || (value > 5.0 && value <= 5.3);
      case 'creatinine':
        return value >= 1.2 && value <= 1.3;
      case 'urea':
        return value >= 20 && value <= 25;
      case 'crp':
        return value >= 3 && value <= 10;
      default:
        return false;
    }
  }

  /**
   * Get physiological bounds for a biomarker
   */
  static getBounds(biomarker: string): PhysiologicalBounds | undefined {
    return this.BOUNDS[biomarker];
  }

  /**
   * Apply soft constraints (nudge toward physiological range)
   */
  static softCorrect(biomarker: string, prediction: number, strength: number = 0.3): number {
    const bounds = this.BOUNDS[biomarker];
    if (!bounds) return prediction;

    // If within range, no correction
    if (prediction >= bounds.min && prediction <= bounds.max) {
      return prediction;
    }

    // Soft push toward bounds
    if (prediction < bounds.min) {
      const deficit = bounds.min - prediction;
      return prediction + deficit * strength;
    } else {
      const excess = prediction - bounds.max;
      return prediction - excess * strength;
    }
  }

  /**
   * Batch correct multiple predictions
   */
  static correctBatch(predictions: { [biomarker: string]: number }): {
    [biomarker: string]: CorrectedPrediction;
  } {
    const corrected: { [biomarker: string]: CorrectedPrediction } = {};

    for (const biomarker in predictions) {
      corrected[biomarker] = this.correct(biomarker, predictions[biomarker]);
    }

    return corrected;
  }

  /**
   * Generate clinical report for corrected predictions
   */
  static generateReport(corrections: { [biomarker: string]: CorrectedPrediction }): string {
    let report = '=== Clinical Correction Report ===\n\n';

    for (const biomarker in corrections) {
      const correction = corrections[biomarker];
      const bounds = this.BOUNDS[biomarker];

      report += `${biomarker.toUpperCase()}\n`;
      report += `  Original: ${correction.original.toFixed(2)} ${bounds?.unit || ''}\n`;
      report += `  Corrected: ${correction.corrected.toFixed(2)} ${bounds?.unit || ''}\n`;
      report += `  Plausible: ${correction.plausible ? 'Yes' : 'No'}\n`;
      report += `  Bounded: ${correction.bounded ? 'Yes' : 'No'}\n`;
      report += `  Severity: ${correction.severity}\n`;
      if (correction.warning) {
        report += `  Warning: ${correction.warning}\n`;
      }
      report += '\n';
    }

    return report;
  }
}
