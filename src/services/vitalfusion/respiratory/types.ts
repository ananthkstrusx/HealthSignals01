/**
 * Forecura Vytalynx - Single-Scan AI Respiratory Dynamics Types
 * Inferred from facial rPPG video without additional sensors
 */

export interface RespiratorySignalInput {
  greenChannelData: number[];
  rppgWaveform: number[];
  hrvData: {
    rrIntervals: number[];
    sdnn: number;
    rmssd: number;
  };
  motionData: number[];
  frameRate: number;
  scanDurationMs: number;
}

export interface RespiratorySignalOutput {
  rawRespiratorySignal: number[];
  signalQualityScore: number; // 0-1
  extractionMethod: 'amplitude_modulation' | 'rsa_pattern' | 'motion_detection' | 'fusion';
}

export interface RespiratoryRateOutput {
  estimatedRR: number; // breaths/min
  rrConfidence: number; // 0-1
  spectralPeakFrequency: number;
  timeDomainRR: number;
  fusedRR: number;
}

export type EffortClassification = 'normal' | 'shallow' | 'elevated';

export interface RespiratoryEffortOutput {
  effortIndex: number; // 0-1
  classification: EffortClassification;
  amplitudeVariability: number;
  phaseConsistency: number;
  hrCouplingStrength: number;
}

export interface BreathVariabilityOutput {
  variabilityScore: number; // 0-1
  rhythmStabilityScore: number; // 0-1
  interBreathIntervalCV: number;
  irregularPatternDetected: boolean;
  tachypneaTrend: boolean;
  bradypneaTrend: boolean;
}

export interface CardiopulmonaryCoherenceOutput {
  coherenceScore: number; // 0-1
  hrRrCoupling: number;
  hrvRespiratoryAlignment: number;
  effortHrConsistency: number;
  penalties: string[];
}

export interface TemporalRespiratoryOutput {
  temporalStabilityScore: number; // 0-1
  circadianAlignmentScore: number; // 0-1
  expectedRRRange: { min: number; max: number };
  deviationFromExpected: number;
}

export interface RespiratoryConfidenceOutput {
  unifiedConfidenceAdjustment: number; // 0-1
  componentWeights: {
    signalQuality: number;
    rrConfidence: number;
    effortStability: number;
    rhythmStability: number;
    cardiopulmonaryCoherence: number;
    temporalCircadian: number;
  };
  confidenceBreakdown: Record<string, number>;
}

export interface RespiratoryDynamicsResult {
  respiratoryRate: number;
  rrConfidence: number;
  effortClassification: EffortClassification;
  effortIndex: number;
  breathVariability: number;
  rhythmStability: number;
  cardiopulmonaryCoherence: number;
  temporalStability: number;
  circadianAlignment: number;
  unifiedConfidenceAdjustment: number;
  disclaimer: string;
  rawSignal?: number[];
  processingMetadata: {
    extractionMethod: string;
    scanDurationMs: number;
    frameRate: number;
    timestamp: string;
  };
}
