/**
 * AcuVital One Training Data Configuration
 * 
 * AcuVital One learns from the world and simulations — never from legacy data.
 * This configuration enforces strict data provenance rules.
 * 
 * EXECUTIVE PRINCIPLE:
 * Synthetic data is used to teach the model robustness and restraint — not reality itself.
 */

// Allowed data sources for AcuVital One AI training
export const ACUVITAL_ALLOWED_TRAINING_SOURCES = {
  realWorld: {
    publicDatasets: [
      'MIMIC-III',      // MIT critical care database
      'PhysioNet',      // Physiological signal datasets
      'eICU',           // Multi-center ICU database
      'UCI-ML',         // UCI Machine Learning Repository
      'PTB-XL',         // ECG dataset
      'MESA',           // Multi-Ethnic Study of Atherosclerosis
    ],
    deidentifiedClinical: true,
    deviceManufacturerSamples: true,
    optInPilotData: true, // Requires explicit consent
  },
  synthetic: {
    physiologicallyAccurate: true,
    edgeCaseSimulations: [
      'tachycardia',
      'bradycardia', 
      'hypoxia',
      'arrhythmia',
      'hypertension',
      'hypotension',
      'fever',
      'hypothermia',
    ],
    demographicBalanced: true,
    ageRanges: ['pediatric', 'adult', 'geriatric'],
    ethnicities: ['diverse_cohort'],
  },
} as const;

// Explicitly disallowed - HARD BLOCK on legacy data
export const ACUVITAL_FORBIDDEN_DATA_SOURCES = [
  'legacy_vitals_*',           // Any legacy vitals table
  'legacy_v2_*',               // Legacy v2 tables
  'vitals_readings',           // Legacy vitals table
  'biomarker_readings',        // Legacy biomarker table
  'derived_embeddings',        // Legacy embeddings
  'legacy_model_weights',      // Legacy model weights
  'legacy_inference_logs',     // Legacy inference traces
  'legacy_patient_*',          // Legacy patient data
  'ai_biomarker_readings',     // Legacy AI readings
] as const;

// Borrowed behavioral patterns (logic only, never data)
export const BORROWED_BEHAVIORAL_PATTERNS = [
  'vital_normalization_logic',
  'trend_detection_patterns',
  'alert_threshold_modeling',
  'temporal_smoothing',
  'anomaly_detection',
  'consent_aware_exposure',
  'role_based_rendering',
  'confidence_gating',
  'sqi_thresholds',
] as const;

// Training data source types
export type TrainingDataSource = {
  id: string;
  name: string;
  type: 'public_dataset' | 'synthetic' | 'deidentified' | 'opt_in_pilot';
  approved: boolean;
  lastVerified: Date;
  recordCount?: number;
  complianceStatus: 'verified' | 'pending' | 'rejected';
};

// Provenance record for audit trail
export interface TrainingDataProvenanceRecord {
  sourceId: string;
  sourceName: string;
  sourceType: TrainingDataSource['type'];
  usedForModel: string;
  usedAt: Date;
  recordsSampled: number;
  consentVerified: boolean;
  approvedBy?: string;
}

// Validate if a data source is allowed
export function isDataSourceAllowed(sourceName: string): boolean {
  // Check against forbidden sources
  for (const forbidden of ACUVITAL_FORBIDDEN_DATA_SOURCES) {
    if (forbidden.endsWith('*')) {
      const prefix = forbidden.slice(0, -1);
      if (sourceName.toLowerCase().startsWith(prefix.toLowerCase())) {
        return false;
      }
    } else if (sourceName.toLowerCase() === forbidden.toLowerCase()) {
      return false;
    }
  }
  
  return true;
}

// Get training data compliance summary
export function getTrainingDataComplianceSummary() {
  return {
    allowedSources: ACUVITAL_ALLOWED_TRAINING_SOURCES,
    forbiddenPatterns: ACUVITAL_FORBIDDEN_DATA_SOURCES,
    borrowedBehavior: BORROWED_BEHAVIORAL_PATTERNS,
    principle: 'AcuVital One learns from the world and simulations — never from legacy or external AI data.',
    executivePrinciple: 'Synthetic data is used to teach the model robustness and restraint — not reality itself.',
  };
}

// ============================================================================
// ML TRAINING SPECIFICATION QUICK REFERENCE
// ============================================================================

/**
 * Model-Specific Synthetic Data Ratios (Quick Reference)
 * 
 * CNN (Image-based scans):
 *   - Pretraining: ≤ 80% synthetic
 *   - Fine-tuning: ≤ 30% synthetic
 *   - Final model: ≥ 70% real data
 * 
 * Vision Transformer (ViT):
 *   - Pretraining only (recommended)
 *   - Fine-tuning: Real data only
 * 
 * 1D CNN (Signals/Waveforms):
 *   - Pretraining: ≤ 60% synthetic
 *   - Fine-tuning: ≤ 25% synthetic
 *   - Final model: ≥ 75% real data
 * 
 * RNN/LSTM (Longitudinal):
 *   - Pretraining: ≤ 50% synthetic
 *   - Fine-tuning: ≤ 20% synthetic
 *   - Final model: ≥ 80% real data
 * 
 * Multimodal Fusion:
 *   - NEVER fully synthetic across all modalities
 *   - At least one modality must be real
 */
export const ML_TRAINING_RATIO_QUICK_REFERENCE = {
  cnn: { pretraining: 0.80, fineTuning: 0.30, minReal: 0.70 },
  vit: { pretraining: 0.80, fineTuning: 0.00, minReal: 1.00 },
  '1d_cnn': { pretraining: 0.60, fineTuning: 0.25, minReal: 0.75 },
  rnn_lstm: { pretraining: 0.50, fineTuning: 0.20, minReal: 0.80 },
  multimodal: { pretraining: 0.40, fineTuning: 0.15, minReal: 0.85 },
} as const;

/**
 * Curriculum Strategy (Quick Reference)
 * 
 * Phase 1 - Warmup (15% of epochs):
 *   - Real data only
 *   - No synthetic allowed
 * 
 * Phase 2 - Augmented (60% of epochs):
 *   - Synthetic augmentation allowed
 *   - Max 50% synthetic per batch
 * 
 * Phase 3 - Consolidation (25% of epochs):
 *   - Real data only
 *   - No synthetic allowed
 */
export const CURRICULUM_STRATEGY_QUICK_REFERENCE = {
  warmup: { ratio: 0.15, syntheticAllowed: false },
  augmented: { ratio: 0.60, syntheticAllowed: true, maxSynthetic: 0.50 },
  consolidation: { ratio: 0.25, syntheticAllowed: false },
} as const;

/**
 * EXPLICIT RED LINES - DO NOT CROSS
 * 
 * ❌ Synthetic data as sole training source
 * ❌ Synthetic-only subgroup representation
 * ❌ Synthetic labels without real anchors
 * ❌ Performance claims from synthetic test sets
 * ❌ Creating unseen pathological signatures
 * ❌ Fully synthetic multimodal samples
 */
export const EXPLICIT_RED_LINES = [
  'synthetic_as_sole_source',
  'synthetic_only_subgroup',
  'synthetic_labels_without_anchors',
  'performance_claims_from_synthetic',
  'unseen_pathology_creation',
  'fully_synthetic_multimodal',
] as const;
