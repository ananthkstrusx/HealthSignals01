/**
 * Global Bias Correction for Forecura Vytalynx
 * 
 * Applies population-level bias corrections to biomarker predictions
 * based on cross-user validation findings AND user calibration feedback.
 * 
 * Corrections are deterministic, stateless, and applied universally.
 * No user data storage, no value clamping.
 */

import { getUnderEstimationBias, applyFeedbackBiasCorrection } from './calibrationFeedbackService';
import { secureLog } from '@/utils/secureLogger';

export interface BiasCorrection {
  biomarker: string;
  offset: number;
  description: string;
}

/**
 * Global bias corrections derived from cross-user validation
 */
const GLOBAL_BIAS_CORRECTIONS: BiasCorrection[] = [
  {
    biomarker: 'HbA1C',
    offset: -0.7,
    description: 'HbA1C overestimation: subtract 0.7% based on validation data'
  },
  {
    biomarker: 'Cholesterol',
    offset: 80,
    description: 'Total Cholesterol underestimation: add 80 mg/dL based on validation data'
  }
];

export class GlobalBiasCorrection {
  /**
   * Apply global bias correction to HbA1C
   * Formula: HbA1C_corrected = HbA1C_pred - 0.7
   */
  static correctHbA1C(predicted: number): number {
    return predicted - 0.7;
  }

  /**
   * Apply global bias correction to Total Cholesterol
   * Formula: Cholesterol_corrected = Cholesterol_pred + 80
   */
  static correctCholesterol(predicted: number): number {
    return predicted + 80;
  }

  /**
   * Apply feedback-learned bias correction to vitals
   * Uses calibration history to correct systematic under/over-estimation
   */
  static correctVitalFromFeedback(vital: string, predicted: number): { 
    corrected: number; 
    wasApplied: boolean;
    correctionFactor: number;
  } {
    const result = applyFeedbackBiasCorrection(vital, predicted);
    return {
      corrected: result.correctedValue,
      wasApplied: result.wasApplied,
      correctionFactor: result.correctionFactor
    };
  }

  /**
   * Apply all global bias corrections to a biomarker value
   * Returns corrected value or original if no correction exists
   * Now includes feedback-learned corrections for vitals
   */
  static applyCorrection(biomarker: string, predicted: number): number {
    // First, try feedback-learned correction for vitals
    const vitalMappings: Record<string, string> = {
      'HR': 'hr',
      'heartRate': 'hr',
      'SBP': 'systolic',
      'systolicBP': 'systolic',
      'DBP': 'diastolic',
      'diastolicBP': 'diastolic',
      'SpO2': 'spo2',
      'RR': 'rr',
      'respiratoryRate': 'rr',
      'Temperature': 'temperature'
    };
    
    const vitalKey = vitalMappings[biomarker];
    if (vitalKey) {
      const feedback = this.correctVitalFromFeedback(vitalKey, predicted);
      if (feedback.wasApplied) {
        return feedback.corrected;
      }
    }
    
    // Fall back to static corrections
    switch (biomarker) {
      case 'HbA1C':
      case 'hba1c':
        return this.correctHbA1C(predicted);
      
      case 'Cholesterol':
      case 'cholesterol':
        return this.correctCholesterol(predicted);
      
      default:
        return predicted; // No correction for this biomarker
    }
  }

  /**
   * Get all configured bias corrections
   */
  static getCorrections(): BiasCorrection[] {
    return GLOBAL_BIAS_CORRECTIONS;
  }

  /**
   * Get feedback-learned corrections for vitals
   */
  static getFeedbackCorrections(): { vital: string; meanError: number; count: number }[] {
    const vitals = ['hr', 'systolic', 'diastolic', 'spo2', 'rr', 'temperature'];
    return vitals.map(vital => {
      const bias = getUnderEstimationBias(vital);
      return {
        vital,
        meanError: bias.meanError,
        count: bias.count
      };
    }).filter(v => v.count > 0);
  }

  /**
   * Generate a report of applied corrections
   */
  static generateCorrectionReport(
    biomarker: string,
    original: number,
    corrected: number
  ): string {
    const correction = GLOBAL_BIAS_CORRECTIONS.find(c => 
      c.biomarker.toLowerCase() === biomarker.toLowerCase()
    );
    
    if (!correction) {
      return `${biomarker}: No bias correction applied (${original})`;
    }
    
    const change = corrected - original;
    const direction = change > 0 ? 'increased' : 'decreased';
    
    return `${biomarker}: ${original.toFixed(2)} → ${corrected.toFixed(2)} ` +
           `(${direction} by ${Math.abs(change).toFixed(2)})`;
  }

  /**
   * Log bias correction application for monitoring
   */
  static logCorrection(biomarker: string, original: number, corrected: number): void {
    secureLog.log(`🎯 Global Bias Correction Applied:`, {
      biomarker,
      original: original.toFixed(2),
      corrected: corrected.toFixed(2),
      delta: (corrected - original).toFixed(2)
    });
  }
}
