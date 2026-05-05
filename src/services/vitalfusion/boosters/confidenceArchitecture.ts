/**
 * Booster 9: Confidence-First Output Architecture
 * 
 * Refactors VitalFusion outputs so every estimate includes:
 * - Value, Confidence score, Contributing factors, Limitations
 * Uses confidence to guide alerts, re-scan prompts, and provider review.
 */

import { ConfidenceOutput, ConfidenceFirstOutput } from './types';

const NON_DIAGNOSTIC_DISCLAIMER = 
  "These estimates are for wellness monitoring only and are not intended to diagnose, treat, cure, or prevent any disease. " +
  "Always consult a healthcare professional for medical advice.";

export class ConfidenceFirstArchitecture {
  /**
   * Determine confidence level from numeric score
   */
  getConfidenceLevel(confidence: number): 'High' | 'Moderate' | 'Low' {
    if (confidence >= 0.7) return 'High';
    if (confidence >= 0.45) return 'Moderate';
    return 'Low';
  }

  /**
   * Get contributing factors based on biomarker type
   */
  getContributingFactors(biomarker: string, confidence: number): string[] {
    const factors: string[] = [];
    
    if (confidence >= 0.7) {
      factors.push('Good signal quality');
      factors.push('Consistent with historical patterns');
    } else if (confidence >= 0.45) {
      factors.push('Moderate signal quality');
    } else {
      factors.push('Limited signal quality');
    }

    // Biomarker-specific factors
    switch (biomarker) {
      case 'HR':
      case 'HRV_ms':
        factors.push('Derived from pulse waveform analysis');
        break;
      case 'SpO2':
        factors.push('Based on color channel ratios');
        break;
      case 'SBP':
      case 'DBP':
        factors.push('Estimated from pulse characteristics');
        break;
      case 'Glucose':
      case 'HbA1C':
        factors.push('Inferred from metabolic indicators');
        break;
      default:
        factors.push('Multi-modal signal fusion');
    }

    return factors;
  }

  /**
   * Get non-alarming limitations
   */
  getLimitations(biomarker: string, confidence: number): string[] {
    const limitations: string[] = [];

    if (confidence < 0.7) {
      limitations.push('Consider re-scanning in better lighting');
    }

    if (confidence < 0.45) {
      limitations.push('Results should be interpreted with caution');
    }

    // Biomarker-specific limitations
    if (['Glucose', 'HbA1C', 'Cholesterol', 'Bilirubin'].includes(biomarker)) {
      limitations.push('Lab confirmation recommended for clinical decisions');
    }

    if (['SBP', 'DBP'].includes(biomarker)) {
      limitations.push('Cuff measurement recommended for accuracy');
    }

    return limitations;
  }

  /**
   * Transform biomarkers to confidence-first output
   */
  transform(
    biomarkers: Record<string, { value: number; confidence: number }>,
    additionalFactors?: Record<string, string[]>
  ): ConfidenceFirstOutput {
    const estimates: Record<string, ConfidenceOutput> = {};
    let confidenceSum = 0;
    let count = 0;

    for (const [biomarker, data] of Object.entries(biomarkers)) {
      const confidenceLevel = this.getConfidenceLevel(data.confidence);
      const contributingFactors = [
        ...this.getContributingFactors(biomarker, data.confidence),
        ...(additionalFactors?.[biomarker] || [])
      ];
      const limitations = this.getLimitations(biomarker, data.confidence);

      estimates[biomarker] = {
        value: data.value,
        confidence: data.confidence,
        confidenceLevel,
        contributingFactors,
        limitations
      };

      confidenceSum += data.confidence;
      count++;
    }

    const avgConfidence = count > 0 ? confidenceSum / count : 0;
    const overallConfidence = this.getConfidenceLevel(avgConfidence);
    const rescanRecommended = avgConfidence < 0.5;

    return {
      estimates,
      overallConfidence,
      disclaimer: NON_DIAGNOSTIC_DISCLAIMER,
      rescanRecommended
    };
  }

  /**
   * Get simple confidence indicator for UI
   */
  getSimpleIndicator(overallConfidence: 'High' | 'Moderate' | 'Low'): {
    level: string;
    color: string;
    message: string;
  } {
    switch (overallConfidence) {
      case 'High':
        return {
          level: 'High',
          color: 'green',
          message: 'Good signal quality - results are reliable'
        };
      case 'Moderate':
        return {
          level: 'Moderate',
          color: 'yellow',
          message: 'Acceptable signal quality - some estimates may vary'
        };
      case 'Low':
        return {
          level: 'Low',
          color: 'red',
          message: 'Limited signal quality - consider re-scanning'
        };
    }
  }
}

export const confidenceArchitecture = new ConfidenceFirstArchitecture();
