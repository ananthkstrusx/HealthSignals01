/**
 * Feature Version Registry
 * 
 * All features must be:
 *   - Explicitly defined
 *   - Versioned
 *   - Immutable once released
 * 
 * Feature changes require a new version.
 * Silent modification is prohibited.
 * 
 * @version 1.0.0
 */

import { DomainType } from './universalContract';

// ============================================================================
// FEATURE DEFINITION TYPES
// ============================================================================

export interface FeatureDefinition {
  id: string;
  name: string;
  version: string;                    // semver format
  domain: DomainType;
  formula: string;                    // Human-readable description
  inputs: string[];
  outputUnit: string;
  createdAt: string;
  isImmutable: boolean;               // Always true after release
  checksum: string;                   // Hash of definition for integrity
  deprecated?: boolean;
  deprecatedBy?: string;              // ID of replacement feature
}

// ============================================================================
// CHECKSUM CALCULATION
// ============================================================================

/**
 * Calculate a simple checksum for feature integrity
 */
function calculateChecksum(definition: Omit<FeatureDefinition, 'checksum'>): string {
  const str = JSON.stringify({
    id: definition.id,
    version: definition.version,
    formula: definition.formula,
    inputs: definition.inputs,
    outputUnit: definition.outputUnit
  });
  
  // Simple hash for integrity checking
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16).padStart(8, '0');
}

// ============================================================================
// FEATURE REGISTRY - VITALS DOMAIN
// ============================================================================

const VITALS_FEATURES: FeatureDefinition[] = [
  {
    id: 'vitals.hr.median_ibi',
    name: 'Heart Rate (Median IBI)',
    version: '1.0.0',
    domain: 'vitals',
    formula: 'HR = median(60000 / RR_intervals_ms)',
    inputs: ['rr_intervals_ms'],
    outputUnit: 'bpm',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
  {
    id: 'vitals.hrv.rmssd',
    name: 'HRV RMSSD',
    version: '1.0.0',
    domain: 'vitals',
    formula: 'RMSSD = sqrt(mean(diff(RR_intervals)^2))',
    inputs: ['rr_intervals_ms'],
    outputUnit: 'ms',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
  {
    id: 'vitals.spo2.ratio',
    name: 'SpO2 (R-ratio method)',
    version: '1.0.0',
    domain: 'vitals',
    formula: 'SpO2 = 110 - 25 * (AC_red/DC_red)/(AC_ir/DC_ir)',
    inputs: ['ac_red', 'dc_red', 'ac_ir', 'dc_ir'],
    outputUnit: '%',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
  {
    id: 'vitals.rr.fft_peak',
    name: 'Respiratory Rate (FFT Peak)',
    version: '1.0.0',
    domain: 'vitals',
    formula: 'RR = peak_frequency(FFT(breathing_signal)) * 60',
    inputs: ['breathing_signal', 'sampling_rate'],
    outputUnit: 'breaths/min',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
  {
    id: 'vitals.bp.ptt_derived',
    name: 'Blood Pressure (PTT-derived)',
    version: '1.0.0',
    domain: 'vitals',
    formula: 'SBP = a * ln(PTT) + b (calibrated)',
    inputs: ['ptt_ms', 'calibration_sbp', 'calibration_dbp'],
    outputUnit: 'mmHg',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
];

// ============================================================================
// FEATURE REGISTRY - METABOLIC DOMAIN
// ============================================================================

const METABOLIC_FEATURES: FeatureDefinition[] = [
  {
    id: 'metabolic.glucose.ppg_proxy',
    name: 'Glucose (PPG Proxy)',
    version: '1.0.0',
    domain: 'metabolic',
    formula: 'Glucose = f(PPG_features, calibration)',
    inputs: ['ppg_features', 'calibration_glucose'],
    outputUnit: 'mg/dL',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
  {
    id: 'metabolic.hba1c.estimated',
    name: 'HbA1c (Estimated)',
    version: '1.0.0',
    domain: 'metabolic',
    formula: 'HbA1c = (mean_glucose + 46.7) / 28.7',
    inputs: ['mean_glucose_90d'],
    outputUnit: '%',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
  {
    id: 'metabolic.cholesterol.total_proxy',
    name: 'Total Cholesterol (Proxy)',
    version: '1.0.0',
    domain: 'metabolic',
    formula: 'TC = f(spectral_features, demographics, calibration)',
    inputs: ['spectral_features', 'age', 'sex', 'calibration_tc'],
    outputUnit: 'mg/dL',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
];

// ============================================================================
// FEATURE REGISTRY - ELECTROLYTES DOMAIN
// ============================================================================

const ELECTROLYTES_FEATURES: FeatureDefinition[] = [
  {
    id: 'electrolytes.sodium.proxy',
    name: 'Sodium (Proxy)',
    version: '1.0.0',
    domain: 'electrolytes',
    formula: 'Na = f(spectral_signature, hydration_state)',
    inputs: ['spectral_signature', 'hydration_index'],
    outputUnit: 'mEq/L',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
  {
    id: 'electrolytes.potassium.proxy',
    name: 'Potassium (Proxy)',
    version: '1.0.0',
    domain: 'electrolytes',
    formula: 'K = f(ecg_morphology, muscle_activity)',
    inputs: ['ecg_features', 'muscle_index'],
    outputUnit: 'mEq/L',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
];

// ============================================================================
// FEATURE REGISTRY - RENAL DOMAIN
// ============================================================================

const RENAL_FEATURES: FeatureDefinition[] = [
  {
    id: 'renal.egfr.ckd_epi',
    name: 'eGFR (CKD-EPI)',
    version: '1.0.0',
    domain: 'renal',
    formula: 'eGFR = 141 * min(Scr/κ,1)^α * max(Scr/κ,1)^-1.209 * 0.993^age * [sex_factor]',
    inputs: ['creatinine', 'age', 'sex'],
    outputUnit: 'mL/min/1.73m²',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
  {
    id: 'renal.creatinine.proxy',
    name: 'Creatinine (Proxy)',
    version: '1.0.0',
    domain: 'renal',
    formula: 'Cr = f(spectral_features, muscle_mass, calibration)',
    inputs: ['spectral_features', 'muscle_mass_index', 'calibration_cr'],
    outputUnit: 'mg/dL',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
];

// ============================================================================
// FEATURE REGISTRY - NEURO DOMAIN
// ============================================================================

const NEURO_FEATURES: FeatureDefinition[] = [
  {
    id: 'neuro.stress.hrv_derived',
    name: 'Stress Score (HRV-derived)',
    version: '1.0.0',
    domain: 'neuro',
    formula: 'Stress = 100 - normalize(ln(RMSSD))',
    inputs: ['hrv_rmssd'],
    outputUnit: 'score',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
  {
    id: 'neuro.fatigue.composite',
    name: 'Fatigue Score (Composite)',
    version: '1.0.0',
    domain: 'neuro',
    formula: 'Fatigue = w1*HRV_fatigue + w2*circadian_offset + w3*activity_level',
    inputs: ['hrv_features', 'circadian_phase', 'activity_level'],
    outputUnit: 'score',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
  {
    id: 'neuro.cognitive_load.pupil_hrv',
    name: 'Cognitive Load',
    version: '1.0.0',
    domain: 'neuro',
    formula: 'CogLoad = f(pupil_dilation, HRV_LF/HF, task_context)',
    inputs: ['pupil_diameter', 'hrv_lf_hf_ratio', 'task_type'],
    outputUnit: 'score',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
];

// ============================================================================
// FEATURE REGISTRY - CIRCADIAN DOMAIN
// ============================================================================

const CIRCADIAN_FEATURES: FeatureDefinition[] = [
  {
    id: 'circadian.stability.cosinor',
    name: 'Circadian Stability Index',
    version: '1.0.0',
    domain: 'circadian',
    formula: 'CSI = R² of cosinor fit to 24h rhythm',
    inputs: ['hr_24h', 'activity_24h', 'timestamp_24h'],
    outputUnit: 'score',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
  {
    id: 'circadian.phase.acrophase',
    name: 'Circadian Acrophase',
    version: '1.0.0',
    domain: 'circadian',
    formula: 'Acrophase = peak_time of cosinor fit',
    inputs: ['hr_24h', 'activity_24h', 'timestamp_24h'],
    outputUnit: 'hours',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
  {
    id: 'circadian.sleep_debt.accumulated',
    name: 'Sleep Debt',
    version: '1.0.0',
    domain: 'circadian',
    formula: 'SleepDebt = sum(max(0, target_sleep - actual_sleep), 7d)',
    inputs: ['sleep_duration_7d', 'target_sleep'],
    outputUnit: 'score',
    createdAt: '2024-01-01T00:00:00Z',
    isImmutable: true,
    checksum: ''
  },
];

// ============================================================================
// FEATURE REGISTRY MAP
// ============================================================================

// Calculate checksums for all features
function initializeChecksums(features: FeatureDefinition[]): FeatureDefinition[] {
  return features.map(f => ({
    ...f,
    checksum: calculateChecksum(f)
  }));
}

const ALL_FEATURES = [
  ...initializeChecksums(VITALS_FEATURES),
  ...initializeChecksums(METABOLIC_FEATURES),
  ...initializeChecksums(ELECTROLYTES_FEATURES),
  ...initializeChecksums(RENAL_FEATURES),
  ...initializeChecksums(NEURO_FEATURES),
  ...initializeChecksums(CIRCADIAN_FEATURES),
];

export const FEATURE_REGISTRY: Map<string, FeatureDefinition> = new Map(
  ALL_FEATURES.map(f => [f.id, f])
);

// ============================================================================
// PUBLIC API
// ============================================================================

/**
 * Get a feature definition by ID
 */
export function getFeature(featureId: string): FeatureDefinition | null {
  return FEATURE_REGISTRY.get(featureId) ?? null;
}

/**
 * Get a specific version of a feature
 */
export function getFeatureVersion(featureId: string, version: string): FeatureDefinition | null {
  const feature = FEATURE_REGISTRY.get(featureId);
  if (!feature) return null;
  
  // For now, we only have single versions - in production, would query version history
  if (feature.version === version) {
    return feature;
  }
  
  return null;
}

/**
 * Validate feature integrity (checksum hasn't changed)
 */
export function validateFeatureIntegrity(featureId: string): {
  isValid: boolean;
  storedChecksum: string;
  calculatedChecksum: string;
} {
  const feature = FEATURE_REGISTRY.get(featureId);
  if (!feature) {
    return { isValid: false, storedChecksum: '', calculatedChecksum: '' };
  }
  
  const calculatedChecksum = calculateChecksum(feature);
  return {
    isValid: feature.checksum === calculatedChecksum,
    storedChecksum: feature.checksum,
    calculatedChecksum
  };
}

/**
 * Get all features for a domain
 */
export function getDomainFeatures(domain: DomainType): FeatureDefinition[] {
  return ALL_FEATURES.filter(f => f.domain === domain);
}

/**
 * Get all feature IDs
 */
export function getAllFeatureIds(): string[] {
  return Array.from(FEATURE_REGISTRY.keys());
}

/**
 * Check if a feature exists
 */
export function featureExists(featureId: string): boolean {
  return FEATURE_REGISTRY.has(featureId);
}

/**
 * Validate all features in registry
 */
export function validateAllFeatures(): {
  valid: string[];
  invalid: string[];
} {
  const valid: string[] = [];
  const invalid: string[] = [];
  
  for (const featureId of FEATURE_REGISTRY.keys()) {
    const result = validateFeatureIntegrity(featureId);
    if (result.isValid) {
      valid.push(featureId);
    } else {
      invalid.push(featureId);
    }
  }
  
  return { valid, invalid };
}
