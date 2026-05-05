/**
 * VitalFusion Accuracy Boosters - Type Definitions
 * 
 * Unified type system for all 12 accuracy and hygiene boosters
 */

// ============================================
// CORE TYPES
// ============================================

export interface BoosterResult {
  success: boolean;
  adjustedValue?: number;
  confidenceModifier: number;  // Multiplier to apply to confidence (0.0 - 1.5)
  warnings: string[];
  metadata: Record<string, any>;
}

export interface ConfidenceOutput {
  value: number;
  confidence: number;
  confidenceLevel: 'High' | 'Moderate' | 'Low';
  contributingFactors: string[];
  limitations: string[];
}

export interface BoosterContext {
  userId: string;
  deviceId?: string;
  sessionId: string;
  timestamp: Date;
  signalQuality: number;
  odSignals?: { R: number[]; G: number[]; B: number[] };
  rppgFeatures?: any;
  facialFeatures?: any;
}

// ============================================
// BOOSTER-SPECIFIC TYPES
// ============================================

// Booster 1: Physiological Plausibility
export interface PlausibilityCheckResult {
  isPlausible: boolean;
  dampingFactor: number;
  violations: PlausibilityViolation[];
}

export interface PlausibilityViolation {
  parameter: string;
  reason: string;
  severity: 'soft' | 'hard';
  adjustment: number;
}

// Booster 2: Signal Fingerprinting
export interface UserSignalFingerprint {
  userId: string;
  fingerprint: {
    avgPulseAmplitude: number;
    avgSNR: number;
    hrvBaseline: number;
    colorChannelRatios: { rg: number; rb: number; gb: number };
    spectralSignature: number[];
  };
  scanCount: number;
  lastUpdated: Date;
  confidence: number;
}

// Booster 3: Micro-Region Confidence
export interface MicroRegionResult {
  regionId: string;
  confidence: number;
  signalStrength: number;
  includeInFusion: boolean;
}

// Booster 4: Illumination Calibration
export interface IlluminationProfile {
  luxLevel: number;
  colorTemperature: number;
  lightSourceType: 'natural' | 'incandescent' | 'fluorescent' | 'led' | 'mixed';
  correctionCurves: { R: number; G: number; B: number };
}

// Booster 5: Cardio-Respiratory Coupling
export interface CouplingValidationResult {
  isValid: boolean;
  couplingStrength: number;
  violations: string[];
  secondaryEstimateTriggered: boolean;
}

// Booster 6: Temporal Truth Modeling
export interface TemporalTrend {
  shortTerm: { mean: number; std: number; samples: number };
  midTerm: { mean: number; std: number; samples: number };
  expectedRange: { min: number; max: number };
  isOutlier: boolean;
}

// Booster 7: Synthetic Augmentation (calibration only)
export interface SyntheticAugmentationConfig {
  enabled: boolean;
  mode: 'training' | 'calibration' | 'validation';
  pathophysiologyTypes: string[];
}

// Booster 8: Signal Salvage
export interface SalvageState {
  isActive: boolean;
  lastGoodWindow: {
    timestamp: Date;
    values: Record<string, number>;
    confidence: number;
  } | null;
  forwardPrediction: Record<string, number> | null;
  degradationDurationMs: number;
}

// Booster 9: Confidence Architecture
export interface ConfidenceFirstOutput {
  estimates: Record<string, ConfidenceOutput>;
  overallConfidence: 'High' | 'Moderate' | 'Low';
  disclaimer: string;
  rescanRecommended: boolean;
}

// Booster 10: Digital Twin Integration
export interface DigitalTwinPriors {
  age: number;
  knownConditions: string[];
  medicationModifiers: { name: string; effect: Record<string, number> }[];
  baselineDeviations: Record<string, number>;
}

// Booster 11: Scan-Context Metadata
export interface ScanContextProfile {
  device: string;
  cameraModel?: string;
  os: string;
  osVersion: string;
  frameRate: number;
  correctionFactors: Record<string, number>;
}

// Booster 12: Anti-Gaming Detection
export interface ArtifactDetectionResult {
  artifactDetected: boolean;
  artifactType: 'motion' | 'occlusion' | 'manipulation' | 'synthetic' | null;
  confidence: number;
  suppressAlerts: boolean;
}

// ============================================
// ORCHESTRATOR TYPES
// ============================================

export interface BoosterOrchestrationResult {
  originalBiomarkers: Record<string, { value: number; confidence: number }>;
  boostedBiomarkers: Record<string, ConfidenceOutput>;
  boostersApplied: string[];
  overallConfidenceLevel: 'High' | 'Moderate' | 'Low';
  processingTimeMs: number;
  warnings: string[];
  rescanRecommended: boolean;
}
