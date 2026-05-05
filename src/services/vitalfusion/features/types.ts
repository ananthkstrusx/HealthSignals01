/**
 * VitalLynx Feature Engineering Types
 * Physiology-grounded, time-aware, and clinically interpretable
 */

// Stage 1A: Perfusion Dynamics
export interface PerfusionFeatureVector {
  beatToBeatSlope: number;
  perfusionVariabilityIndex: number; // CV of pulse amplitude
  pulseRiseDecayAsymmetry: number;
  lowFrequencyDrift: number; // 0.04-0.15 Hz
  medianAmplitude: number;
  iqrAmplitude: number;
  physiologicalBoundsValid: boolean;
  timestamp: string;
}

// Stage 1B: Cardio-Respiratory Coupling
export interface CouplingFeatures {
  rsaStrength: number; // Respiratory sinus arrhythmia
  hrRrPhaseLocking: number; // Phase locking value
  rppgEnvelopeModulation: number;
  couplingScore: number; // [0, 1]
  stableRespiratoryPhase: boolean;
  windowValid: boolean;
}

// Stage 1C: Temporal Stability
export interface TemporalStabilityFeatures {
  windowCoherence: number;
  beatMorphologySimilarity: number;
  crossChannelAgreement: number; // RGB agreement
  morphologyShiftPenalty: number;
  noiseSuppressionModifier: number;
}

// Stage 1D: Optical Response (Fairness-Safe)
export interface OpticalResponseFeatures {
  chrominanceTransferSlope: number;
  specularToDiffuseRatio: number;
  wavelengthDominanceIndex: number; // red vs green
  // NO demographic inference or encoding
}

// Stage 1E: Lighting & Motion Conditioned
export interface EnvironmentalConditionedFeatures {
  motionConditionedSNR: number;
  luxNormalizedAmplitude: number;
  phaseJitterScore: number;
  illuminationStability: number;
  motionStability: number;
}

// Stage 2: Signal Quality Index
export interface VitalLynxSQI {
  score: number; // [0, 1]
  components: {
    motionStability: number;
    lightingAdequacy: number;
    facialCoverage: number;
    rppgSNR: number;
    frameContinuity: number;
  };
  threshold: number;
  shouldBlockInference: boolean;
  qualityLevel: 'insufficient' | 'marginal' | 'acceptable' | 'high';
}

// Stage 3: Latent Feature Compression
export interface LatentFeatureVector {
  compressed: number[];
  dimensionality: number;
  temporalSmoothing: number;
  collapsePenalty: number;
  reconstructionError: number;
}

// Stage 4: Biomarker Task Outputs
export type OrdinalClassification = 'low' | 'normal' | 'high';
export type TrendClassification = 'rising' | 'stable' | 'falling';
export type RiskClassification = 'low' | 'moderate' | 'high';
export type SafetyClassification = 'normal' | 'abnormal';
export type ProgressionClassification = 'stable' | 'worsening';

export interface DirectOpticalOutput {
  value: number;
  confidenceInterval: { lower: number; upper: number };
  probability: number;
  confidence: number;
}

export interface OrdinalOutput {
  classification: OrdinalClassification;
  probabilities: { low: number; normal: number; high: number };
  confidence: number;
}

export interface TrendOutput {
  classification: TrendClassification;
  probabilities: { rising: number; stable: number; falling: number };
  confidence: number;
}

export interface RiskOutput {
  classification: RiskClassification;
  probabilities: { low: number; moderate: number; high: number };
  confidence: number;
}

export interface SafetyOutput {
  classification: SafetyClassification;
  probabilities: { normal: number; abnormal: number };
  confidence: number;
}

export interface ProgressionOutput {
  classification: ProgressionClassification;
  probabilities: { stable: number; worsening: number };
  confidence: number;
}

// Stage 4: Complete Biomarker Outputs
export interface BiomarkerTaskOutputs {
  // Direct Optical (Regression + CI)
  spo2?: DirectOpticalOutput;
  heartRate?: DirectOpticalOutput;
  respiratoryRate?: DirectOpticalOutput;
  
  // Indirect Optical (Ordinal Classification)
  hemoglobin?: OrdinalOutput;
  bilirubin?: OrdinalOutput;
  
  // Metabolic/Inflammatory (Trend & Risk Only)
  glucose?: TrendOutput;
  hba1c?: ProgressionOutput;
  cholesterol?: RiskOutput;
  crp?: RiskOutput;
  creatinine?: RiskOutput;
  urea?: RiskOutput;
  
  // Electrolytes (Safety Detection Only)
  sodium?: SafetyOutput;
  potassium?: SafetyOutput;
  
  // Abstention tracking
  abstentions: string[];
}

// Stage 5: Confidence & Uncertainty
export interface UncertaintyMetrics {
  epistemic: number; // Model uncertainty
  aleatoric: number; // Data uncertainty
  temporalStabilityModifier: number;
  finalConfidence: number;
  sqiCapped: boolean;
}

// Stage 7: Feature Ablation
export interface FeatureAblationResult {
  featureName: string;
  aurocImpact: number;
  sensitivityImpact: number;
  calibrationImpact: number;
  groupDeltaMetrics: {
    sqiGatedParity: number;
  };
  clinicalInterpretation: string;
}

// Complete Feature Engineering Output
export interface VitalLynxFeatureEngineOutput {
  // Stage 1: Feature blocks
  perfusion: PerfusionFeatureVector;
  coupling: CouplingFeatures;
  temporalStability: TemporalStabilityFeatures;
  opticalResponse: OpticalResponseFeatures;
  environmental: EnvironmentalConditionedFeatures;
  
  // Stage 2: SQI
  sqi: VitalLynxSQI;
  
  // Stage 3: Latent representation
  latent: LatentFeatureVector;
  
  // Stage 4: Biomarker outputs
  biomarkers: BiomarkerTaskOutputs;
  
  // Stage 5: Uncertainty
  uncertainty: UncertaintyMetrics;
  
  // Metadata
  timestamp: string;
  processingTimeMs: number;
  pipelineVersion: string;
}
