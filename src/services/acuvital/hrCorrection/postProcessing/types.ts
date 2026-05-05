/**
 * HR Post-Processing Correction Types
 * Types for physiology-aware HR correction modules
 */

export interface HRCorrectionLog {
  timestamp: number;
  hr_before: number;
  hr_after: number;
  correction_module: string;
  correction_reason: string;
  confidence_before: number;
  confidence_after: number;
  metadata?: Record<string, any>;
}

export interface HarmonicCandidate {
  hr: number;
  multiplier: number;
  spectralEnergy: number;
  ibiConsistency: number;
  combinedScore: number;
}

export interface HarmonicResolutionResult {
  hr_original: number;
  hr_corrected: number;
  selected_harmonic: number; // 1.0, 1.5, or 2.0
  candidates: HarmonicCandidate[];
  correction_applied: boolean;
  reason: string;
}

export interface PeakRegularityResult {
  hr_original: number;
  hr_corrected: number;
  time_domain_score: number;
  freq_domain_score: number;
  override_applied: boolean;
  peak_interval_variance: number;
  upstroke_sharpness: number;
  periodicity_score: number;
}

export interface AgePriorResult {
  hr_original: number;
  hr_corrected: number;
  hr_prior: number;
  alpha_weight: number;
  age_band: string;
  risk_flags: string[];
  correction_magnitude: number;
}

export interface MultiWindowResult {
  hr_6s: number;
  hr_8s: number;
  hr_12s: number;
  hr_median: number;
  hr_final: number;
  window_variance: number;
}

export interface ConfidenceBoostResult {
  hr_original: number;
  hr_boosted: number;
  boost_applied: boolean;
  boost_amount: number;
  conditions_met: string[];
  conditions_failed: string[];
}

export interface HRPostProcessingResult {
  hr_raw: number;
  hr_harmonic: number;
  hr_peak_corrected: number;
  hr_age_prior: number;
  hr_temporal: number;
  hr_final: number;
  confidence: number;
  corrections_applied: string[];
  logs: HRCorrectionLog[];
  processing_time_ms: number;
}

export interface HRPostProcessingConfig {
  enableHarmonicResolution: boolean;
  enablePeakRegularity: boolean;
  enableAgePrior: boolean;
  enableTemporalFix: boolean;
  enableConfidenceBoost: boolean;
  shadowMode: boolean; // A/B testing mode - log but don't apply
  ageBand?: string;
  riskFlags?: string[];
}

export interface AgePriorLookup {
  [key: string]: {
    baseHR: number;
    range: [number, number];
  };
}

// Updated age prior table per EMERGENCY FIX spec
export const AGE_PRIOR_TABLE: AgePriorLookup = {
  '0-30': { baseHR: 74, range: [60, 100] },
  '30-45': { baseHR: 72, range: [60, 100] },  // New band per spec
  '30-40': { baseHR: 72, range: [60, 100] },
  '40-50': { baseHR: 72, range: [58, 100] },
  '46-60': { baseHR: 70, range: [56, 100] },  // New band per spec
  '50-60': { baseHR: 70, range: [56, 100] },
  '60-70': { baseHR: 68, range: [55, 100] },  // Updated per spec
  '60+': { baseHR: 68, range: [55, 100] },    // New band per spec
  '70-80': { baseHR: 70, range: [55, 95] },
  '80+': { baseHR: 72, range: [55, 95] },
  'unknown': { baseHR: 72, range: [55, 100] }
};

export const RISK_FLAG_ADJUSTMENTS: Record<string, number> = {
  'stiffness': 3,
  'frailty': 4,
  'hypertension': 2,
  'diabetes': 2,
  'cardiac_history': 3,
  'low_perfusion': 5
};
