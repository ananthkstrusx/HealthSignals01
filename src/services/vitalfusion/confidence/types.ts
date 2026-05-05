/**
 * Confidence Intelligence Layer - Type Definitions
 * Non-diagnostic, regulator-friendly confidence computation
 */

export interface ROISignalData {
  region: 'forehead' | 'leftCheek' | 'rightCheek' | 'nasalBridge';
  snr: number;
  motionVariance: number;
  illuminationStability: number;
  signal: number[];
}

export interface SignalQualityConfidence {
  score: number; // 0-1
  roiScores: Record<string, number>;
  fusedSignalQuality: number;
  suppressedRegions: string[];
}

export interface TemporalStabilityIndex {
  score: number; // 0-1
  signalChangeStdDev: number;
  maxPhysiologicalVariance: number;
  artifactsDetected: number;
  windowDurationMs: number;
}

export interface PhysiologicalCoherenceScore {
  score: number; // 0-1
  penalties: CoherencePenalty[];
  validatedRelationships: number;
  violatedRelationships: number;
}

export interface CoherencePenalty {
  relationship: string;
  severity: number;
  description: string;
}

export interface CircadianAlignmentScore {
  score: number; // 0-1
  timeOfDay: string;
  expectedMean: number;
  observedValue: number;
  tolerance: number;
  alignmentStatus: 'aligned' | 'minor_deviation' | 'significant_deviation';
}

export interface PopulationFitConfidence {
  score: number; // 0-1
  ageBand: string;
  skinToneProxy: number;
  cardiometabolicRiskBand: string;
  validatedSamplesInCohort: number;
  totalSamples: number;
  cohortRepresentationLevel: 'high' | 'moderate' | 'low';
}

export interface BiomarkerStabilityScore {
  score: number; // 0-1
  biomarker: string;
  shortTermVariance: number;
  expectedBiologicalVariance: number;
  stabilityClass: 'high' | 'moderate' | 'low';
  trendConsistent: boolean;
  historyDepth: number;
  // NEW: Deviation persistence tracking from Master Deck Spec
  deviationPersistence?: {
    daysAboveNormal: number;
    daysBelowNormal: number;
    isChronicDeviation: boolean;
    deviationDirection: 'above' | 'below' | 'normal';
    consecutiveDays: number;
  };
}

export interface FinalConfidenceScore {
  score: number; // 0-100 percentage
  components: {
    sqc: number;
    tsi: number;
    pcs: number;
    cas: number;
    pfc: number;
    bss: number;
  };
  weights: {
    sqc: number;
    tsi: number;
    pcs: number;
    cas: number;
    pfc: number;
    bss: number;
  };
  confidenceLevel: 'high' | 'moderate' | 'low';
  predictionInterval?: { lower: number; upper: number };
}

export interface ConfidenceGatingResult {
  gated: boolean;
  originalClassification: string;
  adjustedClassification: string;
  guidanceMessages: string[];
  scanImprovementSuggestions: string[];
  displayValue: boolean;
}

export interface ConfidenceIntelligenceOutput {
  finalConfidence: FinalConfidenceScore;
  signalQuality: SignalQualityConfidence;
  temporalStability: TemporalStabilityIndex;
  physiologicalCoherence: PhysiologicalCoherenceScore;
  circadianAlignment: CircadianAlignmentScore;
  populationFit: PopulationFitConfidence;
  biomarkerStability: Record<string, BiomarkerStabilityScore>;
  gating: ConfidenceGatingResult;
  processingTimeMs: number;
  disclaimer: string;
}

export interface ConfidenceIntelligenceConfig {
  sqcWeight: number;
  tsiWeight: number;
  pcsWeight: number;
  casWeight: number;
  pfcWeight: number;
  bssWeight: number;
  lowConfidenceThreshold: number;
  moderateConfidenceThreshold: number;
  temporalWindowMs: number;
}

/**
 * Updated confidence thresholds for ≥90% target
 * Scientific basis: Enhanced signal processing + multi-session priors + calibration
 */
export const DEFAULT_CONFIDENCE_CONFIG: ConfidenceIntelligenceConfig = {
  sqcWeight: 0.25,
  tsiWeight: 0.15,
  pcsWeight: 0.20,
  casWeight: 0.10,
  pfcWeight: 0.15,
  bssWeight: 0.15,
  lowConfidenceThreshold: 65,      // Raised from 50 (reflects improved baseline)
  moderateConfidenceThreshold: 85, // Raised from 75 (target: ≥90% under optimal)
  temporalWindowMs: 20000,
};

export interface VitalsInput {
  heartRate?: number;
  respiratoryRate?: number;
  hrv?: number;
  spO2?: number;
  systolicBP?: number;
  diastolicBP?: number;
}

export interface BiomarkersInput {
  hemoglobin?: number;
  hbA1c?: number;
  cholesterol?: number;
  glucose?: number;
}

export interface UserContext {
  userId?: string;
  age?: number;
  skinToneProxy?: number; // 1-6 Fitzpatrick scale proxy
  cardiometabolicRisk?: 'low' | 'moderate' | 'high';
  scanTimestamp?: Date;
  timezone?: string;
}
