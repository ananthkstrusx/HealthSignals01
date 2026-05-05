/**
 * AI Estimation Enforcement Types
 * Platform-wide standards for AI-generated outputs
 */

export type AIClassification = 'low' | 'normal' | 'moderate' | 'high';

export type TrendDirection = 'improving' | 'stable' | 'declining' | 'insufficient_data';

export interface AIEstimationData {
  /** Parameter name (e.g., "Heart Rate", "Glucose") */
  parameter: string;
  
  /** Estimated numeric value */
  value: number;
  
  /** Unit of measurement */
  unit: string;
  
  /** Classification - REQUIRED */
  classification: AIClassification;
  
  /** Confidence score 0-1 - REQUIRED */
  confidence: number;
  
  /** Baseline value for comparison (optional) */
  baseline?: number;
  
  /** Trend direction based on historical data */
  trend?: TrendDirection;
  
  /** Trend percentage change */
  trendPercentage?: number;
  
  /** Extended data for provider views */
  providerExtended?: {
    confidenceInterval?: [number, number];
    signalBreakdown?: Record<string, number>;
    rawSignalQuality?: number;
    processingMetadata?: Record<string, unknown>;
  };
}

export interface AIEstimationValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

/** Phrases that indicate diagnostic/lab-equivalent language - FORBIDDEN */
export const FORBIDDEN_DIAGNOSTIC_PHRASES = [
  'diagnosis',
  'diagnosed',
  'confirms',
  'confirmed',
  'definitive',
  'clinical result',
  'lab result',
  'test result',
  'medical test',
  'blood test',
  'laboratory',
  'pathology',
  'conclusive',
  'definite',
  'certain',
  'proven',
  'established',
] as const;

/** Required disclaimer text */
export const AI_ESTIMATION_DISCLAIMER = 
  'This is an AI-generated estimation for informational purposes only. ' +
  'It is not a medical diagnosis and should not replace professional medical advice, ' +
  'diagnosis, or treatment. Always consult a qualified healthcare provider.';

/** Short disclaimer for compact displays */
export const AI_ESTIMATION_DISCLAIMER_SHORT = 
  'AI estimation only. Not a medical diagnosis.';
