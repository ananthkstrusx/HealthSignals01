/**
 * AcuVital One — Synthetic Data → ML Training Specification
 * 
 * Regulator-Grade Technical Specification for Scan Engine Models
 * 
 * EXECUTIVE PRINCIPLE:
 * Synthetic data is used to teach the model robustness and restraint — not reality itself.
 * 
 * This specification governs the safe, effective, and auditable use of fairness-corrected
 * synthetic data to train, pretrain, and augment machine-learning models.
 * 
 * Applies to:
 * - Imaging-based scan models (CNN, ViT)
 * - Signal and waveform models (1D CNN, RNN, Transformers)
 * - Multimodal fusion models (image + signal + metadata)
 * - Calibration, quality, and confidence models
 * 
 * Explicit non-goals:
 * - Synthetic data must not introduce new clinical claims
 * - Synthetic data must not replace real data for final clinical validation
 */

// ============================================================================
// 1️⃣ SYNTHETIC DATA TYPOLOGY
// ============================================================================

export type SyntheticDataType = 
  | 'distribution_matched'    // Mirrors real population - Pretraining/augmentation
  | 'edge_case_amplified'     // Rare but plausible patterns - Robustness training
  | 'noise_perturbed'         // Sensor, motion, lighting variation - Generalization
  | 'fairness_balanced'       // Controlled subgroup parity - Bias stabilization
  | 'counterfactual';         // Same signal, altered context - Attribution testing only

export const SYNTHETIC_DATA_TYPOLOGY: Record<SyntheticDataType, {
  description: string;
  allowedUses: string[];
  forbiddenUses: string[];
  maxRatioInBatch: number;
}> = {
  distribution_matched: {
    description: 'Mirrors real population distribution',
    allowedUses: ['pretraining', 'augmentation', 'warmup'],
    forbiddenUses: ['sole_training_source', 'clinical_validation'],
    maxRatioInBatch: 0.80,
  },
  edge_case_amplified: {
    description: 'Rare but physiologically plausible patterns',
    allowedUses: ['robustness_training', 'edge_case_coverage', 'stress_testing'],
    forbiddenUses: ['sole_training_source', 'unseen_pathology_creation'],
    maxRatioInBatch: 0.30,
  },
  noise_perturbed: {
    description: 'Sensor, motion, lighting variation',
    allowedUses: ['generalization', 'noise_robustness', 'sensor_dropout_recovery'],
    forbiddenUses: ['sole_training_source', 'signal_fabrication'],
    maxRatioInBatch: 0.25,
  },
  fairness_balanced: {
    description: 'Controlled subgroup parity for bias stabilization',
    allowedUses: ['bias_stabilization', 'fairness_calibration', 'subgroup_parity'],
    forbiddenUses: ['sole_subgroup_representation', 'demographic_fabrication'],
    maxRatioInBatch: 0.40,
  },
  counterfactual: {
    description: 'Same signal with altered context for attribution testing',
    allowedUses: ['attribution_testing', 'model_interpretability'],
    forbiddenUses: ['training', 'validation', 'performance_claims'],
    maxRatioInBatch: 0.10,
  },
};

// ============================================================================
// 2️⃣ PRECONDITIONS (HARD GATES)
// ============================================================================

export interface SyntheticDataPreconditions {
  fairnessCorrelationCorrected: boolean;
  protectedAttributesDecorrelated: boolean;
  residualDeltasWithinThreshold: boolean;
  statisticalFidelityValidated: boolean;
  distributionOverlapConfirmed: {
    firstOrderStats: boolean;    // mean, variance
    secondOrderStats: boolean;   // correlations, PSD for signals
    morphologicalFeatures: boolean; // edges, contours, rhythms
  };
  reverseIdentifiabilityChecked: {
    membershipInferenceRisk: number;  // Must be ≤ threshold
    nearestNeighborDistance: number;  // Must be ≥ minimum
    threshold: number;
    minimum: number;
  };
  useIntentDeclared: SyntheticDataIntent;
}

export type SyntheticDataIntent = 
  | 'pretraining'
  | 'augmentation'
  | 'robustness'
  | 'fairness_calibration';

export const PRECONDITION_THRESHOLDS = {
  membershipInferenceRiskMax: 0.05,      // 5% maximum
  nearestNeighborDistanceMin: 0.15,      // 15% minimum
  firstOrderStatOverlap: 0.95,           // 95% overlap required
  secondOrderStatOverlap: 0.90,          // 90% overlap required
  morphologicalOverlap: 0.85,            // 85% overlap required
} as const;

export function validatePreconditions(
  conditions: SyntheticDataPreconditions
): { passed: boolean; violations: string[] } {
  const violations: string[] = [];

  if (!conditions.fairnessCorrelationCorrected) {
    violations.push('Fairness correlation correction not completed');
  }
  if (!conditions.protectedAttributesDecorrelated) {
    violations.push('Protected attributes not decorrelated from target labels');
  }
  if (!conditions.residualDeltasWithinThreshold) {
    violations.push('Residual deltas exceed predefined thresholds');
  }
  if (!conditions.statisticalFidelityValidated) {
    violations.push('Statistical fidelity not validated');
  }
  if (!conditions.distributionOverlapConfirmed.firstOrderStats) {
    violations.push('First-order statistics distribution overlap not confirmed');
  }
  if (!conditions.distributionOverlapConfirmed.secondOrderStats) {
    violations.push('Second-order statistics distribution overlap not confirmed');
  }
  if (!conditions.distributionOverlapConfirmed.morphologicalFeatures) {
    violations.push('Morphological features distribution overlap not confirmed');
  }
  if (conditions.reverseIdentifiabilityChecked.membershipInferenceRisk > 
      conditions.reverseIdentifiabilityChecked.threshold) {
    violations.push('Membership inference risk exceeds threshold');
  }
  if (conditions.reverseIdentifiabilityChecked.nearestNeighborDistance < 
      conditions.reverseIdentifiabilityChecked.minimum) {
    violations.push('Nearest neighbor distance below minimum');
  }

  return {
    passed: violations.length === 0,
    violations,
  };
}

// ============================================================================
// 3️⃣ MODEL-SPECIFIC TRAINING SPECIFICATIONS
// ============================================================================

export type ModelArchitecture = 
  | 'cnn'                     // Image-based scans
  | 'vision_transformer'      // Global context scans
  | '1d_cnn'                  // Signals/waveforms
  | 'rnn_lstm'                // Longitudinal scans
  | 'temporal_transformer'    // Temporal consistency
  | 'multimodal_fusion';      // Image + signal + metadata

export interface ModelTrainingSpec {
  architecture: ModelArchitecture;
  typicalUse: string[];
  inputRequirements: Record<string, string>;
  syntheticRatioRules: {
    pretraining: { max: number; description: string };
    fineTuning: { max: number; description: string };
    finalModel: { minReal: number; description: string };
  };
  constraints: string[];
  validationChecks: string[];
  forbiddenActions: string[];
}

export const MODEL_TRAINING_SPECS: Record<ModelArchitecture, ModelTrainingSpec> = {
  cnn: {
    architecture: 'cnn',
    typicalUse: ['image_based_scans', 'spatial_pattern_recognition'],
    inputRequirements: {
      resolution: 'identical_to_real_pipeline',
      dynamicRange: 'identical_normalization',
      compressionArtifacts: 'matched_to_device_profile',
    },
    syntheticRatioRules: {
      pretraining: { max: 0.80, description: 'Up to 80% synthetic allowed' },
      fineTuning: { max: 0.30, description: '≤ 30% synthetic allowed' },
      finalModel: { minReal: 0.70, description: '≥ 70% real data required' },
    },
    constraints: [
      'Synthetic samples must not dominate class boundaries',
      'Gradients monitored to prevent synthetic overfitting',
      'Feature map similarity validated between real/synthetic',
    ],
    validationChecks: [
      'Feature map similarity (early layers)',
      'Activation drift between real vs synthetic batches',
      'Saliency map consistency',
    ],
    forbiddenActions: [
      'Synthetic-only class boundary definition',
      'Amplitude-based gradient dominance',
    ],
  },

  vision_transformer: {
    architecture: 'vision_transformer',
    typicalUse: ['global_context_scans', 'structural_relationships'],
    inputRequirements: {
      patchStatistics: 'contrast_texture_illumination_matched',
      textureEntropy: 'distribution_matched',
      globalIllumination: 'matched_to_real',
    },
    syntheticRatioRules: {
      pretraining: { max: 0.80, description: 'Pretraining only (recommended)' },
      fineTuning: { max: 0.0, description: 'Real data only for fine-tuning' },
      finalModel: { minReal: 1.0, description: '100% real data for final model' },
    },
    constraints: [
      'ViTs are more sensitive to distribution shifts',
      'Synthetic patch statistics must match contrast/texture/illumination',
      'Attention pattern consistency required',
    ],
    validationChecks: [
      'Patch statistics distribution match',
      'Attention weight pattern consistency',
      'Embedding space overlap analysis',
    ],
    forbiddenActions: [
      'Synthetic fine-tuning',
      'Distribution-shifted patch injection',
    ],
  },

  '1d_cnn': {
    architecture: '1d_cnn',
    typicalUse: ['time_series_scans', 'physiological_signals'],
    inputRequirements: {
      powerSpectralDensity: 'preserved',
      interBeatVariability: 'preserved',
      smoothingArtifacts: 'none_allowed',
    },
    syntheticRatioRules: {
      pretraining: { max: 0.60, description: 'Up to 60% synthetic allowed' },
      fineTuning: { max: 0.25, description: '≤ 25% synthetic allowed' },
      finalModel: { minReal: 0.75, description: '≥ 75% real data required' },
    },
    constraints: [
      'Power spectral density must be preserved',
      'Inter-beat/inter-event variability preserved',
      'No smoothing artifacts in synthetic data',
    ],
    validationChecks: [
      'PSD comparison real vs synthetic',
      'IBI variability distribution match',
      'Artifact detection on synthetic samples',
    ],
    forbiddenActions: [
      'Creating unseen pathological signatures',
      'Smoothing-induced temporal artifacts',
    ],
  },

  rnn_lstm: {
    architecture: 'rnn_lstm',
    typicalUse: ['longitudinal_scans', 'temporal_consistency_modeling'],
    inputRequirements: {
      temporalCausality: 'strictly_preserved',
      sequenceContinuity: 'physiologically_valid',
      stateTransitions: 'realistic',
    },
    syntheticRatioRules: {
      pretraining: { max: 0.50, description: 'Up to 50% synthetic allowed' },
      fineTuning: { max: 0.20, description: '≤ 20% synthetic allowed' },
      finalModel: { minReal: 0.80, description: '≥ 80% real data required' },
    },
    constraints: [
      'Synthetic sequences must preserve temporal causality',
      'No time-warped labels allowed',
      'No artificially extended stable periods',
    ],
    validationChecks: [
      'Temporal causality verification',
      'State transition probability match',
      'Hidden state activation pattern consistency',
    ],
    forbiddenActions: [
      'Time-warped label creation',
      'Artificially extended stable periods',
      'Causality-violating sequences',
    ],
  },

  temporal_transformer: {
    architecture: 'temporal_transformer',
    typicalUse: ['temporal_attention_scans', 'long_range_dependencies'],
    inputRequirements: {
      temporalCausality: 'strictly_preserved',
      attentionPatterns: 'physiologically_valid',
      positionEncoding: 'matched_to_real_duration',
    },
    syntheticRatioRules: {
      pretraining: { max: 0.50, description: 'Up to 50% synthetic allowed' },
      fineTuning: { max: 0.15, description: '≤ 15% synthetic allowed' },
      finalModel: { minReal: 0.85, description: '≥ 85% real data required' },
    },
    constraints: [
      'Temporal attention patterns must be physiologically valid',
      'Position encoding must match real data duration profiles',
      'Long-range dependencies must be realistic',
    ],
    validationChecks: [
      'Attention weight temporal pattern analysis',
      'Position encoding distribution match',
      'Long-range dependency correlation',
    ],
    forbiddenActions: [
      'Attention pattern fabrication',
      'Unrealistic long-range correlations',
    ],
  },

  multimodal_fusion: {
    architecture: 'multimodal_fusion',
    typicalUse: ['image_signal_metadata_scans', 'cross_modal_learning'],
    inputRequirements: {
      modalityAlignment: 'temporally_synchronized',
      crossModalConsistency: 'physiologically_valid',
      metadataAccuracy: 'verified',
    },
    syntheticRatioRules: {
      pretraining: { max: 0.40, description: 'Up to 40% synthetic allowed' },
      fineTuning: { max: 0.15, description: '≤ 15% synthetic allowed' },
      finalModel: { minReal: 0.85, description: '≥ 85% real data required' },
    },
    constraints: [
      'Never fully synthetic across all modalities simultaneously',
      'At least one modality must be real in any sample',
      'Cross-modal correlations must match real data',
    ],
    validationChecks: [
      'Cross-modal correlation verification',
      'Fusion layer activation pattern analysis',
      'Modality contribution balance check',
    ],
    forbiddenActions: [
      'Fully synthetic multimodal samples',
      'Spurious cross-modal correlation injection',
      'Modality shortcut exploitation',
    ],
  },
};

// ============================================================================
// 4️⃣ LABEL HANDLING RULES
// ============================================================================

export const LABEL_HANDLING_RULES = {
  groundTruthLabels: {
    rule: 'Labels must originate from real data',
    enforcement: 'Synthetic transformations inherit labels, no invention',
    interpolation: 'FORBIDDEN',
  },
  confidenceLabels: {
    rule: 'Synthetic data must not inflate confidence',
    purpose: 'Used to regularize uncertainty, not sharpen it',
    inflationPrevention: 'MANDATORY',
  },
  softLabels: {
    rule: 'Soft labels may be propagated but not sharpened',
    maxConfidenceFromSynthetic: 0.85,
  },
} as const;

// ============================================================================
// 5️⃣ TRAINING PIPELINE CONTROLS
// ============================================================================

export interface BatchCompositionRules {
  minRealSamplesRatio: number;
  balancedSubgroupRepresentation: boolean;
  controlledSyntheticDiversity: boolean;
  maxSyntheticFromSingleType: number;
}

export const BATCH_COMPOSITION_RULES: BatchCompositionRules = {
  minRealSamplesRatio: 0.50,           // ≥ 50% real samples in each batch
  balancedSubgroupRepresentation: true,
  controlledSyntheticDiversity: true,
  maxSyntheticFromSingleType: 0.25,    // No single synthetic type > 25% of batch
};

export type CurriculumPhase = 'warmup' | 'augmented' | 'consolidation';

export interface CurriculumStrategy {
  phase: CurriculumPhase;
  syntheticAllowed: boolean;
  maxSyntheticRatio: number;
  description: string;
  durationEpochsRatio: number;
}

export const CURRICULUM_STRATEGY: CurriculumStrategy[] = [
  {
    phase: 'warmup',
    syntheticAllowed: false,
    maxSyntheticRatio: 0.0,
    description: 'Real-only warmup phase',
    durationEpochsRatio: 0.15,  // 15% of total epochs
  },
  {
    phase: 'augmented',
    syntheticAllowed: true,
    maxSyntheticRatio: 0.50,
    description: 'Synthetic-augmented mid-training',
    durationEpochsRatio: 0.60,  // 60% of total epochs
  },
  {
    phase: 'consolidation',
    syntheticAllowed: false,
    maxSyntheticRatio: 0.0,
    description: 'Real-only consolidation phase',
    durationEpochsRatio: 0.25,  // 25% of total epochs
  },
];

// ============================================================================
// 6️⃣ MONITORING & DRIFT DETECTION
// ============================================================================

export interface TrainingMonitoringMetrics {
  lossDivergence: {
    realBatchLoss: number;
    syntheticBatchLoss: number;
    divergenceRatio: number;
    threshold: number;
  };
  gradientNormImbalance: {
    realGradientNorm: number;
    syntheticGradientNorm: number;
    imbalanceRatio: number;
    threshold: number;
  };
  featureEmbeddingOverlap: {
    overlapScore: number;
    minRequired: number;
  };
}

export const MONITORING_THRESHOLDS = {
  lossDivergenceMax: 0.20,           // 20% max divergence
  gradientNormImbalanceMax: 0.30,    // 30% max imbalance
  featureEmbeddingOverlapMin: 0.80,  // 80% minimum overlap
  activationDriftMax: 0.15,          // 15% max drift
  saliencyConsistencyMin: 0.85,      // 85% minimum consistency
} as const;

export interface PostTrainingValidation {
  syntheticAblationTest: {
    performanceWithSynthetic: number;
    performanceWithoutSynthetic: number;
    degradationThreshold: number;
  };
  realOnlyReEvaluation: {
    sensitivity: number;
    specificity: number;
    auc: number;
    calibrationError: number;
  };
  fairnessReconfirmation: {
    subgroupDeltas: Record<string, number>;
    maxDeltaThreshold: number;
    passed: boolean;
  };
}

// ============================================================================
// 7️⃣ VALIDATION & AUDIT ARTIFACTS
// ============================================================================

export interface TrainingAuditArtifacts {
  syntheticDataProvenanceReport: {
    sources: Array<{
      sourceId: string;
      sourceType: SyntheticDataType;
      recordCount: number;
      generatedAt: string;
      fairnessValidated: boolean;
    }>;
    totalSyntheticRecords: number;
    totalRealRecords: number;
    syntheticRatio: number;
  };
  fairnessDeltaComparison: {
    realOnlyMetrics: Record<string, number>;
    mixedDataMetrics: Record<string, number>;
    syntheticImpact: Record<string, number>;
  };
  syntheticAblationResults: {
    baselinePerformance: number;
    withSyntheticPerformance: number;
    contribution: number;
  };
  subgroupSensitivityCurves: Array<{
    subgroup: string;
    sensitivityValues: number[];
    thresholds: number[];
  }>;
  trainingConfigLockfile: {
    modelArchitecture: ModelArchitecture;
    syntheticTypes: SyntheticDataType[];
    batchComposition: BatchCompositionRules;
    curriculumStrategy: CurriculumStrategy[];
    frozenAt: string;
    hash: string;
  };
}

// ============================================================================
// 8️⃣ EXPLICIT RED LINES (DO NOT CROSS)
// ============================================================================

export const EXPLICIT_RED_LINES = {
  syntheticAsSoleSource: {
    rule: 'Synthetic data as sole training source',
    status: 'FORBIDDEN',
    enforcement: 'HARD_BLOCK',
  },
  syntheticOnlySubgroup: {
    rule: 'Synthetic-only subgroup representation',
    status: 'FORBIDDEN',
    enforcement: 'HARD_BLOCK',
  },
  syntheticLabelsWithoutAnchors: {
    rule: 'Synthetic labels without real anchors',
    status: 'FORBIDDEN',
    enforcement: 'HARD_BLOCK',
  },
  performanceClaimsFromSynthetic: {
    rule: 'Performance claims derived from synthetic test sets',
    status: 'FORBIDDEN',
    enforcement: 'HARD_BLOCK',
  },
  unseenPathologyCreation: {
    rule: 'Creating unseen pathological signatures via synthetic data',
    status: 'FORBIDDEN',
    enforcement: 'HARD_BLOCK',
  },
  fullySyntheticMultimodal: {
    rule: 'Fully synthetic samples across all modalities simultaneously',
    status: 'FORBIDDEN',
    enforcement: 'HARD_BLOCK',
  },
} as const;

export function checkRedLineViolation(
  action: keyof typeof EXPLICIT_RED_LINES
): { violated: boolean; message: string } {
  const redLine = EXPLICIT_RED_LINES[action];
  return {
    violated: true,
    message: `RED LINE VIOLATION: ${redLine.rule} is ${redLine.status} with ${redLine.enforcement} enforcement`,
  };
}

// ============================================================================
// 9️⃣ SYNTHETIC DATA USAGE VALIDATOR
// ============================================================================

export interface SyntheticUsageValidation {
  modelArchitecture: ModelArchitecture;
  trainingPhase: CurriculumPhase;
  syntheticRatio: number;
  syntheticTypes: SyntheticDataType[];
  hasRealLabels: boolean;
  hasRealSubgroupRepresentation: boolean;
}

export function validateSyntheticUsage(
  usage: SyntheticUsageValidation
): { valid: boolean; violations: string[]; warnings: string[] } {
  const violations: string[] = [];
  const warnings: string[] = [];

  const spec = MODEL_TRAINING_SPECS[usage.modelArchitecture];
  const curriculumPhase = CURRICULUM_STRATEGY.find(c => c.phase === usage.trainingPhase);

  // Check curriculum phase rules
  if (curriculumPhase && !curriculumPhase.syntheticAllowed && usage.syntheticRatio > 0) {
    violations.push(
      `Synthetic data not allowed in ${usage.trainingPhase} phase (current: ${(usage.syntheticRatio * 100).toFixed(1)}%)`
    );
  }

  // Check model-specific ratio limits
  if (usage.trainingPhase === 'augmented') {
    if (usage.syntheticRatio > spec.syntheticRatioRules.fineTuning.max) {
      violations.push(
        `Synthetic ratio ${(usage.syntheticRatio * 100).toFixed(1)}% exceeds fine-tuning limit ${(spec.syntheticRatioRules.fineTuning.max * 100)}%`
      );
    }
  }

  // Check label anchoring
  if (!usage.hasRealLabels) {
    violations.push('Synthetic labels without real anchors - RED LINE VIOLATION');
  }

  // Check subgroup representation
  if (!usage.hasRealSubgroupRepresentation) {
    violations.push('Synthetic-only subgroup representation - RED LINE VIOLATION');
  }

  // Check synthetic type limits
  for (const syntheticType of usage.syntheticTypes) {
    const typeSpec = SYNTHETIC_DATA_TYPOLOGY[syntheticType];
    if (typeSpec.forbiddenUses.includes('training') && usage.trainingPhase !== 'warmup') {
      violations.push(`Synthetic type ${syntheticType} forbidden for training`);
    }
  }

  // Warnings for preferred thresholds
  if (usage.syntheticRatio > 0.40 && usage.syntheticRatio <= 0.50) {
    warnings.push('Synthetic ratio approaching maximum limit');
  }

  return {
    valid: violations.length === 0,
    violations,
    warnings,
  };
}

// ============================================================================
// 🔟 EXECUTIVE SUMMARY
// ============================================================================

export const EXECUTIVE_SUMMARY = {
  principle: 'Synthetic data is used to teach the model robustness and restraint — not reality itself.',
  enforced: true,
  version: '1.0.0',
  lastUpdated: '2026-02-01',
  applicableTo: [
    'Imaging-based scan models (CNN, ViT)',
    'Signal and waveform models (1D CNN, RNN, Transformers)',
    'Multimodal fusion models (image + signal + metadata)',
    'Calibration, quality, and confidence models',
  ],
  explicitNonGoals: [
    'Synthetic data must not introduce new clinical claims',
    'Synthetic data must not replace real data for final clinical validation',
  ],
} as const;
