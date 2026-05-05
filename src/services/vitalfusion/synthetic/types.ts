/**
 * Forecura VitalLynx - Synthetic Data Generation & Confidence Enhancement Engine
 * Type Definitions
 */

// ============================================
// MODULE 1: Synthetic rPPG Signal Generator
// ============================================
export interface SyntheticRPPGConfig {
  hrRange: { min: number; max: number }; // 40-160 bpm
  hrvMetrics: {
    rmssd: { min: number; max: number };
    sdnn: { min: number; max: number };
    lfHfRatio: { min: number; max: number };
  };
  rsaCoupling: number; // 0-1 respiratory sinus arrhythmia strength
  perfusionAmplitudeVariance: number;
  phaseNoise: number;
  motionJitter: number;
  durationSeconds: number;
  samplingRate: number;
}

export interface SyntheticRPPGOutput {
  id: string;
  timeSeries: number[];
  timestamps: number[];
  metadata: {
    targetHR: number;
    targetHRV: { rmssd: number; sdnn: number; lfHf: number };
    rsaStrength: number;
    perfusionIndex: number;
    noiseLevel: number;
    motionArtifacts: number;
    generatedAt: string;
    configHash: string;
  };
  qualityScore: number;
  physiologicallyValid: boolean;
}

// ============================================
// MODULE 2: Video Domain Synthesis Layer
// ============================================
export interface VideoDomainConfig {
  lighting: { min: number; max: number }; // 20-1200 lux
  whiteBalanceDrift: number;
  cameraNoise: number;
  compressionArtifacts: number;
  rollingShutterEffect: boolean;
  frameDropProbability: number;
  resolution: { width: number; height: number };
  fps: number;
}

export interface SyntheticVideoFrameOutput {
  frameIndex: number;
  signalConditionedPixels: number[][];
  illuminationLevel: number;
  whiteBalanceOffset: { r: number; g: number; b: number };
  noiseLevel: number;
  compressionQuality: number;
  isDroppedFrame: boolean;
  rollingShutterOffset: number;
}

// ============================================
// MODULE 3: Skin Reflectance Augmentation
// ============================================
export interface SkinReflectanceConfig {
  fitzpatrickType: 1 | 2 | 3 | 4 | 5 | 6;
  melaninIndex: number; // 0-1
  chrominanceAdjustment: { cb: number; cr: number };
  preserveGeometry: boolean;
}

export interface SkinReflectanceOutput {
  adjustedChannels: {
    r: number[];
    g: number[];
    b: number[];
  };
  melaninScaling: number;
  chrominanceOffset: { cb: number; cr: number };
  geometryPreserved: boolean;
}

// ============================================
// MODULE 4: Motion-Conditioned Augmentation
// ============================================
export interface MotionAugmentationConfig {
  headYaw: { min: number; max: number }; // degrees
  headPitch: { min: number; max: number };
  headRoll: { min: number; max: number };
  talkingProbability: number;
  coughingProbability: number;
  breathingAmplitude: number;
}

export interface MotionAugmentationOutput {
  frameAnnotations: MotionFrameAnnotation[];
  corruptedSegments: { start: number; end: number; reason: string }[];
  cleanSegments: { start: number; end: number }[];
  overallMotionScore: number;
}

export interface MotionFrameAnnotation {
  frameIndex: number;
  yaw: number;
  pitch: number;
  roll: number;
  isTalking: boolean;
  isCoughing: boolean;
  breathingPhase: number;
  isCorrupted: boolean;
  corruptionReason?: string;
}

// ============================================
// MODULE 5: Biomarker Feature-Space Synthesis
// ============================================
export interface BiomarkerFeatureConfig {
  rppgSpectralRatios: boolean;
  perfusionStabilityIndices: boolean;
  signalQualityScores: boolean;
  riskBandLabels: ('low' | 'moderate' | 'high')[];
}

export interface SyntheticBiomarkerFeatures {
  id: string;
  features: {
    rppgSpectralRatios: {
      redGreen: number;
      greenBlue: number;
      redBlue: number;
    };
    perfusionStability: {
      index: number;
      variance: number;
      trend: 'stable' | 'increasing' | 'decreasing';
    };
    signalQuality: {
      snr: number;
      motionArtifact: number;
      illuminationStability: number;
    };
  };
  riskBand: 'low' | 'moderate' | 'high';
  // Explicitly NO numeric biomarker values - only categorical
  numericBiomarkersBlocked: true;
  generatedAt: string;
}

// ============================================
// MODULE 6: Digital Twin Trajectory Synthesis
// ============================================
export interface TwinTrajectoryConfig {
  timelineLength: number; // days
  samplesPerDay: number;
  physiologicalDeltaConstraints: {
    maxHRChangePerDay: number;
    maxHRVChangePerDay: number;
    maxBPChangePerDay: number;
  };
  baselineAnchoring: boolean;
  trendStabilization: boolean;
}

export interface SyntheticTwinTrajectory {
  id: string;
  timeline: TwinTrajectoryPoint[];
  baselineAnchor: {
    hr: number;
    hrv: number;
    bp: { systolic: number; diastolic: number };
  };
  trendDirection: 'improving' | 'stable' | 'declining';
  physiologicalConstraintsEnforced: boolean;
  generatedAt: string;
}

export interface TwinTrajectoryPoint {
  dayIndex: number;
  timestamp: string;
  values: {
    hr: number;
    hrv: number;
    bp: { systolic: number; diastolic: number };
  };
  deltaFromPrevious: {
    hr: number;
    hrv: number;
    bp: { systolic: number; diastolic: number };
  };
  withinConstraints: boolean;
}

// ============================================
// MODULE 7: Confidence Engineering
// ============================================
export interface ConfidenceEngineConfig {
  signalQualityWeight: number;
  stabilityWeight: number;
  uncertaintyWeight: number;
  populationFitWeight: number;
}

export interface ConfidenceOutput {
  finalConfidence: number; // 0-100
  components: {
    signalQuality: number;
    stability: number;
    epistemicUncertainty: number;
    aleatoricUncertainty: number;
    populationFit: number;
  };
  sqi: number; // Signal Quality Index
  confidenceLevel: 'low' | 'moderate' | 'high' | 'very_high';
  breakdown: ConfidenceBreakdownItem[];
}

export interface ConfidenceBreakdownItem {
  factor: string;
  contribution: number;
  weight: number;
  explanation: string;
}

// ============================================
// MODULE 8: Consensus Modeling
// ============================================
export interface ConsensusModelConfig {
  ensembleSize: number; // 3-5 models
  agreementThreshold: number;
  diversityRequirement: number;
}

export interface ConsensusOutput {
  predictions: number[];
  agreementScore: number;
  consensusValue: number;
  disagreementRegions: { start: number; end: number; variance: number }[];
  modelContributions: { modelId: string; weight: number; prediction: number }[];
}

// ============================================
// MODULE 9: Governance & Auditability
// ============================================
export interface DataLineage {
  id: string;
  dataType: 'synthetic' | 'real';
  purpose: 'training' | 'validation' | 'calibration';
  generationMethod?: string;
  sourceDatasetId?: string;
  transformations: string[];
  version: string;
  createdAt: string;
  createdBy: string;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  action: 'generate' | 'train' | 'validate' | 'deploy' | 'export';
  entityType: 'dataset' | 'model' | 'pipeline' | 'report';
  entityId: string;
  metadata: Record<string, unknown>;
  complianceTags: ('fda' | 'irb' | 'hipaa' | 'gdpr')[];
  userId: string;
}

export interface GovernanceReport {
  syntheticDataUsage: {
    totalSamples: number;
    trainingOnly: number;
    validationExcluded: number;
  };
  realDataValidation: {
    totalSamples: number;
    confidenceMetrics: {
      mean: number;
      std: number;
      p95: number;
    };
  };
  modelVersions: {
    modelId: string;
    version: string;
    trainedOn: string;
    syntheticRatio: number;
  }[];
  auditTrail: AuditLogEntry[];
}

// ============================================
// UI Panel Types
// ============================================
export interface SyntheticCoverageData {
  demographics: {
    fitzpatrickType: number;
    ageGroup: string;
    coverage: number;
  }[];
  conditions: {
    condition: string;
    coverage: number;
    sampleCount: number;
  }[];
  overallCoverage: number;
}

export interface RobustnessHeatmapData {
  lightingLevels: number[];
  motionLevels: number[];
  heatmap: number[][];
  worstCase: { lighting: number; motion: number; robustness: number };
  bestCase: { lighting: number; motion: number; robustness: number };
}

export interface ConfidenceBreakdownData {
  currentScore: number;
  targetScore: number;
  factors: {
    name: string;
    current: number;
    target: number;
    improvement: number;
  }[];
  recommendations: string[];
}

export interface TwinStabilityData {
  trajectories: {
    id: string;
    stability: number;
    trend: 'improving' | 'stable' | 'declining';
    constraintViolations: number;
  }[];
  overallStability: number;
  constraintCompliance: number;
}
