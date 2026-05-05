/**
 * VitalFusion Layered Correction Module Types
 * Multi-layer correction system for biomarker alignment
 */

export interface BiomarkerValues {
  HbA1c?: number;
  Glucose?: number;
  Cholesterol?: number;
  Hemoglobin?: number;
  Bilirubin?: number;
  Creatinine?: number;
  Urea?: number;
  Potassium?: number;
  Sodium?: number;
  Magnesium?: number;
  Calcium?: number;
  CRP?: number;
  [key: string]: number | undefined;
}

export interface CorrectionDeltas {
  [biomarker: string]: number;
}

export interface CorrectionWeights {
  [biomarker: string]: number;
}

export interface ClinicalThresholds {
  [biomarker: string]: {
    low: number;
    high: number;
    unit: string;
  };
}

export interface BiomarkerFlags {
  [biomarker: string]: 'GREEN' | 'YELLOW' | 'RED FLAG';
}

export interface ConfidenceMetrics {
  [biomarker: string]: {
    score: number; // 0-1
    level: 'low' | 'medium' | 'high';
    factors: string[];
  };
}

export interface CorrectionAuditLog {
  timestamp: string;
  userId: string;
  biomarker: string;
  rppgValue: number;
  labValue?: number;
  delta: number;
  weight: number;
  correctedValue: number;
  flag: string;
  confidence: number;
  source: 'rPPG' | 'lab' | 'calibrated';
  correctionLogic: string;
  version: string;
}

export interface LayeredCorrectionResult {
  biomarker: string;
  original: number;
  corrected: number;
  delta: number;
  weight: number;
  flag: 'GREEN' | 'YELLOW' | 'RED FLAG';
  confidence: {
    score: number;
    level: 'low' | 'medium' | 'high';
  };
  auditLog: CorrectionAuditLog;
}

export interface LayeredCorrectionConfig {
  enableDeltaMapping: boolean;
  enableResidualCorrection: boolean;
  enableConfidenceScoring: boolean;
  enableAuditTrail: boolean;
  defaultWeights: CorrectionWeights;
  thresholds: ClinicalThresholds;
  version: string;
}
