/**
 * Calibration Feedback Service for VitalFusion
 * 
 * Captures user calibration events (raw estimate vs reference value) to:
 * 1. Track systematic under/over-estimation biases
 * 2. Provide feedback to ML training for model improvement
 * 3. Apply real-time global bias corrections
 */

import { secureLog } from '@/utils/secureLogger';

export interface CalibrationFeedbackSample {
  id: string;
  userId: string;
  timestamp: string;
  vital: 'hr' | 'systolic' | 'diastolic' | 'spo2' | 'rr' | 'temperature';
  rawEstimate: number;          // What the AI estimated
  referenceValue: number;       // What the user's device measured
  errorPercent: number;         // (reference - estimate) / reference * 100
  errorDirection: 'under' | 'over' | 'accurate';
  signalQuality?: number;       // SQI at time of calibration (0-1)
  demographics?: {
    age?: number;
    fitzpatrick?: number;
    sex?: 'M' | 'F';
  };
}

export interface BiasStatistics {
  vital: string;
  meanErrorPercent: number;     // Positive = under-estimation, negative = over-estimation
  stdErrorPercent: number;
  sampleCount: number;
  lastUpdated: string;
}

const STORAGE_KEY = 'vitalfusion-calibration-feedback';
const MAX_SAMPLES = 100; // Keep last 100 calibrations per vital

/**
 * Record a calibration feedback sample
 */
export function recordCalibrationFeedback(sample: CalibrationFeedbackSample): void {
  try {
    const samples = getCalibrationFeedbackSamples();
    
    // Add the new sample
    samples.push(sample);
    
    // Keep only the most recent samples per vital type
    const vitalSamples: Record<string, CalibrationFeedbackSample[]> = {};
    samples.forEach(s => {
      if (!vitalSamples[s.vital]) vitalSamples[s.vital] = [];
      vitalSamples[s.vital].push(s);
    });
    
    // Trim to MAX_SAMPLES per vital
    const trimmedSamples: CalibrationFeedbackSample[] = [];
    Object.values(vitalSamples).forEach(vitals => {
      const sorted = vitals.sort((a, b) => 
        new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );
      trimmedSamples.push(...sorted.slice(0, MAX_SAMPLES));
    });
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trimmedSamples));
    
    secureLog.log('📊 Calibration feedback recorded:', {
      vital: sample.vital,
      errorPercent: sample.errorPercent.toFixed(1) + '%',
      direction: sample.errorDirection
    });
  } catch (err) {
    secureLog.error('Failed to record calibration feedback:', err);
  }
}

/**
 * Get all calibration feedback samples
 */
export function getCalibrationFeedbackSamples(): CalibrationFeedbackSample[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

/**
 * Get samples for a specific vital
 */
export function getVitalFeedbackSamples(vital: string): CalibrationFeedbackSample[] {
  return getCalibrationFeedbackSamples().filter(s => s.vital === vital);
}

/**
 * Calculate under/over-estimation bias for a vital
 * Returns mean error percentage (positive = under-estimation)
 */
export function getUnderEstimationBias(vital: string): { meanError: number; stdError: number; count: number } {
  const samples = getVitalFeedbackSamples(vital);
  
  if (samples.length === 0) {
    return { meanError: 0, stdError: 0, count: 0 };
  }
  
  const errors = samples.map(s => s.errorPercent);
  const meanError = errors.reduce((sum, e) => sum + e, 0) / errors.length;
  
  // Calculate standard deviation
  const variance = errors.reduce((sum, e) => sum + Math.pow(e - meanError, 2), 0) / errors.length;
  const stdError = Math.sqrt(variance);
  
  return {
    meanError,
    stdError,
    count: samples.length
  };
}

/**
 * Get bias statistics for all vitals
 */
export function getAllBiasStatistics(): BiasStatistics[] {
  const vitals = ['hr', 'systolic', 'diastolic', 'spo2', 'rr', 'temperature'];
  
  return vitals.map(vital => {
    const bias = getUnderEstimationBias(vital);
    const samples = getVitalFeedbackSamples(vital);
    const lastSample = samples.sort((a, b) => 
      new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
    )[0];
    
    return {
      vital,
      meanErrorPercent: bias.meanError,
      stdErrorPercent: bias.stdError,
      sampleCount: bias.count,
      lastUpdated: lastSample?.timestamp || ''
    };
  }).filter(s => s.sampleCount > 0);
}

/**
 * Apply feedback-based bias correction to a raw value
 * Only applies if we have sufficient calibration data (3+ samples)
 */
export function applyFeedbackBiasCorrection(vital: string, rawValue: number): { 
  correctedValue: number; 
  wasApplied: boolean; 
  correctionFactor: number 
} {
  const bias = getUnderEstimationBias(vital);
  
  // Require at least 3 calibration samples for reliable correction
  if (bias.count < 3) {
    return { 
      correctedValue: rawValue, 
      wasApplied: false, 
      correctionFactor: 1.0 
    };
  }
  
  // Only apply correction if the bias is significant (>5% mean error)
  if (Math.abs(bias.meanError) < 5) {
    return { 
      correctedValue: rawValue, 
      wasApplied: false, 
      correctionFactor: 1.0 
    };
  }
  
  // Apply percentage correction
  // If mean error is +15% (under-estimation), multiply by 1.15
  const correctionFactor = 1 + (bias.meanError / 100);
  const correctedValue = rawValue * correctionFactor;
  
  secureLog.log(`🔧 Feedback bias correction for ${vital}: ×${correctionFactor.toFixed(3)} (based on ${bias.count} calibrations)`);
  
  return {
    correctedValue,
    wasApplied: true,
    correctionFactor
  };
}

/**
 * Clear all calibration feedback data
 */
export function clearCalibrationFeedback(): void {
  localStorage.removeItem(STORAGE_KEY);
  secureLog.log('🗑️ Calibration feedback cleared');
}

/**
 * Export feedback data for analysis
 */
export function exportCalibrationFeedback(): string {
  const samples = getCalibrationFeedbackSamples();
  const stats = getAllBiasStatistics();
  
  return JSON.stringify({
    exportedAt: new Date().toISOString(),
    statistics: stats,
    samples
  }, null, 2);
}
