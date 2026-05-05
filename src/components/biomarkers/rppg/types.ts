/**
 * Enhanced rPPG Pipeline Types for Patent-Ready Vitals & Biomarkers
 * Access-controlled implementation for high-accuracy non-invasive measurements
 */

export interface RPPGInput {
  videoData: ImageData | HTMLVideoElement | null;
  samplingFrequency: number;
  ecgSignal?: number[];
  demographicMetadata?: {
    age?: number;
    gender?: 'male' | 'female';
    bmi?: number;
    ethnicity?: string;
    fitzpatrickType?: string;
  };
  calibrationValues?: {
    bloodPressure?: { systolic: number; diastolic: number };
    spO2?: number;
    labBiomarkers?: {
      hemoglobin?: number;
      glucose?: number;
      cholesterol?: number;
      hbA1c?: number;
      bilirubin?: number;
    };
  };
  // Real OD signals from camera - bypasses fake preprocessing
  odSignals?: { R: number[]; G: number[]; B: number[]; Y: number[] };
}

export interface VitalWithConfidence {
  value: number;
  confidence: number;
}

export interface HRVMetrics {
  SDNN: number;
  RMSSD: number;
  pNN50: number;
  LF_HF: number;
  confidence: number;
}

export interface BloodPressureResult {
  systolic: number;
  diastolic: number;
  confidence: number;
}

export interface EnhancedRPPGOutput {
  HeartRate_bpm: VitalWithConfidence;
  RespirationRate_bpm: VitalWithConfidence;
  HRV_ms: HRVMetrics;
  BloodPressure_mmHg: BloodPressureResult;
  SpO2_pct: VitalWithConfidence;
  Hemoglobin_gdl: VitalWithConfidence;
  HbA1c_pct: VitalWithConfidence;
  Glucose_mgdl: VitalWithConfidence;
  Cholesterol_mgdl: VitalWithConfidence;
  Bilirubin_mgdl: VitalWithConfidence;
  Hydration_pct: VitalWithConfidence;
  Temperature_F?: VitalWithConfidence; // NEW: Temperature in Fahrenheit
  SignalQuality: 'good' | 'medium' | 'poor';
  ProcessingMetadata?: {
    roiDetected: boolean;
    motionArtifacts: number;
    illuminationScore: number;
    snrValues: { R: number; G: number; B: number };
    calibrationStatus: string;
    processingTime: number;
  };
}

export interface ROIDetectionResult {
  x: number;
  y: number;
  width: number;
  height: number;
  confidence: number;
  roiType: 'face' | 'fingertip' | 'forehead';
}

export interface RPPGSignals {
  R: number[];
  G: number[];
  B: number[];
  timestamps: number[];
  quality: number[];
}

export interface PreprocessingResult {
  signals: RPPGSignals;
  roi: ROIDetectionResult;
  snr: { R: number; G: number; B: number };
  motionScore: number;
  illuminationScore: number;
}

export interface PeakDetectionResult {
  peaks: number[];
  intervals: number[];
  confidence: number;
  snrWeighted: boolean;
}

export interface BiomarkerFeatures {
  morphological: {
    pulseAmplitude: number;
    upstrokeTime: number;
    dicrotricNotch: number;
    areaRatios: number[];
  };
  spectral: {
    harmonicPower: number[];
    fundamentalFreq: number;
    spectralCentroid: number;
  };
  temporal: {
    meanInterval: number;
    variability: number;
    skewness: number;
    kurtosis: number;
  };
}