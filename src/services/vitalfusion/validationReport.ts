/**
 * LF-013: Clinical Validation Report Automation
 * Generates standardized reports for investigator review
 */

import { CalibrationCurve } from './calibrationModule';
import { RegressionMetrics } from './lossFunction';
import { CorrectedPrediction } from './clinicalCorrection';

export interface ValidationReport {
  reportId: string;
  timestamp: number;
  biomarkers: {
    [biomarker: string]: {
      metrics: RegressionMetrics;
      calibration: CalibrationCurve;
      samplePredictions: CorrectedPrediction[];
    };
  };
  summary: {
    totalSamples: number;
    averageR2: number;
    averageAUC: number;
    averageSensitivity: number;
    averageSpecificity: number;
    passed: boolean;
  };
  acceptanceCriteria: {
    minR2: number;
    minSensitivity: number;
    minSpecificity: number;
  };
}

export class ValidationReportGenerator {
  private static readonly ACCEPTANCE_CRITERIA = {
    minR2: 0.6,
    minSensitivity: 0.95,
    minSpecificity: 0.95
  };

  /**
   * Generate validation report
   */
  static generate(data: {
    biomarkers: {
      [biomarker: string]: {
        metrics: RegressionMetrics;
        calibration: CalibrationCurve;
        samplePredictions: CorrectedPrediction[];
      };
    };
    totalSamples: number;
  }): ValidationReport {
    const biomarkerNames = Object.keys(data.biomarkers);
    
    // Calculate summary statistics
    const r2Values = biomarkerNames.map(b => data.biomarkers[b].metrics.r2);
    const aucValues = biomarkerNames.map(b => data.biomarkers[b].calibration.auc);
    const sensValues = biomarkerNames.map(b => data.biomarkers[b].calibration.sensitivity);
    const specValues = biomarkerNames.map(b => data.biomarkers[b].calibration.specificity);

    const averageR2 = r2Values.reduce((a, b) => a + b, 0) / r2Values.length;
    const averageAUC = aucValues.reduce((a, b) => a + b, 0) / aucValues.length;
    const averageSensitivity = sensValues.reduce((a, b) => a + b, 0) / sensValues.length;
    const averageSpecificity = specValues.reduce((a, b) => a + b, 0) / specValues.length;

    // Check if passed acceptance criteria
    const passed = averageR2 >= this.ACCEPTANCE_CRITERIA.minR2 &&
                   averageSensitivity >= this.ACCEPTANCE_CRITERIA.minSensitivity &&
                   averageSpecificity >= this.ACCEPTANCE_CRITERIA.minSpecificity;

    return {
      reportId: `VF-VAL-${Date.now()}`,
      timestamp: Date.now(),
      biomarkers: data.biomarkers,
      summary: {
        totalSamples: data.totalSamples,
        averageR2,
        averageAUC,
        averageSensitivity,
        averageSpecificity,
        passed
      },
      acceptanceCriteria: this.ACCEPTANCE_CRITERIA
    };
  }

  /**
   * Generate JSON report
   */
  static toJSON(report: ValidationReport): string {
    return JSON.stringify(report, null, 2);
  }

  /**
   * Generate markdown summary
   */
  static toMarkdown(report: ValidationReport): string {
    let md = `# VitalFusion Clinical Validation Report\n\n`;
    md += `**Report ID:** ${report.reportId}\n`;
    md += `**Date:** ${new Date(report.timestamp).toISOString()}\n`;
    md += `**Status:** ${report.summary.passed ? '✅ PASSED' : '❌ FAILED'}\n\n`;

    md += `## Summary\n\n`;
    md += `- Total Samples: ${report.summary.totalSamples}\n`;
    md += `- Average R²: ${report.summary.averageR2.toFixed(3)}\n`;
    md += `- Average AUC: ${report.summary.averageAUC.toFixed(3)}\n`;
    md += `- Average Sensitivity: ${(report.summary.averageSensitivity * 100).toFixed(1)}%\n`;
    md += `- Average Specificity: ${(report.summary.averageSpecificity * 100).toFixed(1)}%\n\n`;

    md += `## Biomarker Results\n\n`;
    for (const biomarker in report.biomarkers) {
      const data = report.biomarkers[biomarker];
      md += `### ${biomarker.toUpperCase()}\n\n`;
      md += `- RMSE: ${data.metrics.rmse.toFixed(3)}\n`;
      md += `- R²: ${data.metrics.r2.toFixed(3)}\n`;
      md += `- AUC: ${data.calibration.auc.toFixed(3)}\n`;
      md += `- Sensitivity: ${(data.calibration.sensitivity * 100).toFixed(1)}%\n`;
      md += `- Specificity: ${(data.calibration.specificity * 100).toFixed(1)}%\n\n`;
    }

    return md;
  }

  /**
   * Save report to localStorage
   */
  static async save(report: ValidationReport): Promise<void> {
    const key = `validation-report-${report.reportId}`;
    const { encryptedMedicalStorage } = await import('../encryptedMedicalStorage');
    await encryptedMedicalStorage.setItem(key, JSON.parse(this.toJSON(report)), 'validation');
    console.log(`✅ Validation report saved (encrypted): ${report.reportId}`);
  }
}
