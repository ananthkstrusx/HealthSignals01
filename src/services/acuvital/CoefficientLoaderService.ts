/**
 * Coefficient Loader Service
 * 
 * Runtime service for loading learned coefficients into estimation engines.
 * DB-first: loads defaults from acuvital_coefficient_defaults table.
 * Zero hard-coding: all constants come from database.
 */

import { supabase } from '@/integrations/supabase/client';
import { 
  type LearnedCoefficientBundle, 
  type HRCorrectionFactors,
  type BPPTTCoefficients,
  type ConfidenceAdjusters,
  type DemographicAdjustments,
  type MetabolicCoefficients,
  type SpO2Coefficients,
  type RespiratoryCoefficients,
  type HRVCoefficients,
  type RhythmCoefficients,
  type CPHIWeights,
  type TrajectoryThresholds,
  type CircadianCoefficients,
} from './syntheticPipeline/SyntheticToCoefficientsService';
import type { NCECoefficientBundle } from './syntheticPipeline/NCECoefficientDerivationService';

interface CachedCoefficients {
  bundle: LearnedCoefficientBundle;
  userId: string;
  loadedAt: Date;
  expiresAt: Date;
}

interface CachedDefaults {
  defaults: Record<string, any>;
  loadedAt: Date;
  expiresAt: Date;
}

// Cache TTL: 1 hour
const CACHE_TTL_MS = 60 * 60 * 1000;

// Neutral fallbacks (multiplier=1.0, offset=0) — used ONLY if DB is completely unreachable
const NEUTRAL_FALLBACKS: Record<string, any> = {
  hr: { correction_factors: { fitzpatrick: {}, age: {}, gender: {} } },
  bp: { systolic_base: 95, systolic_factor: 15, diastolic_base: 60, diastolic_factor: 8 },
  confidence: { sqi_weight: 0.9, anchor_weight: 0.6, demographic_weight: 0.15, coherence_bonus: 0.05 },
  demographic: { ethnicity: {}, bmi: {} },
  metabolic: { hemoglobin_od_scale: 8.0, hemoglobin_base: 10.0, hemoglobin_gender_factor_male: 1.08, hemoglobin_gender_factor_female: 1.0, hba1c_base: 5.0, hba1c_variance_scale: 2.0, glucose_base: 90.0, glucose_hrv_weight: 30.0, glucose_spectral_weight: 50.0, cholesterol_base: 150.0, cholesterol_scatter_scale: 50.0 },
  spo2: { ratio_intercept: 110.0, ratio_slope: -20.0, fitzpatrick_corrections: {} },
  respiratory: { crossing_scale: 1.0, slow_component_weight: 1.0, anchor_weight: 0.55 },
  hrv: { rmssd_scale: 1.0, sdnn_correction: 1.0, min_rr_intervals: 5 },
  rhythm: { ibi_jitter_normal: 40, ibi_jitter_irregular: 120, ibi_jitter_afib: 250, afib_threshold: 0.75, irregularity_threshold: 0.50, waveform_noise_normal: 0, waveform_noise_irregular: 10, waveform_noise_afib: 20, confidence_weights: { modelProbability: 0.5, signalQuality: 0.3, featureStability: 0.2 }, afib_base_iri: 800, afib_base_range: 300 },
  cphi: { weights: { stability: 0.25, metabolic: 0.20, autonomic: 0.20, risk: 0.20, baseline: 0.15 }, reference_ranges: { hr: { mean: 72, std: 12 }, hrvSDNN: { min: 20, max: 120 }, rr: { mean: 16, std: 4 }, pulseAmp: { min: 0.5, max: 5.0 }, perfusion: { min: 0.1, max: 2.0 } }, vsi_weights: { hrv: 0.4, hr_deviation: 0.3, rr_variability: 0.3 }, mbi_weights: { perfusion: 0.5, hrv: 0.3, pulse_amplitude: 0.2 }, nrc_weights: { coherence: 0.6, respiration_coupling: 0.4 } },
  trajectory: { hr_hard_delta: 25, hr_soft_delta: 15, sys_hard_delta: 25, sys_soft_delta: 15, dia_hard_delta: 18, dia_soft_delta: 10, confidence_bypass: 0.50 },
  circadian: { nighttime_recovery_weight: 0.35, non_dipping_threshold: 0.10, amplitude_ratio_baseline: 1.15, rhythm_consistency_weight: 0.25, disruption_decay_rate: 0.08 },
  nce: null,
};

class CoefficientLoaderService {
  private cache: CachedCoefficients | null = null;
  private defaultsCache: CachedDefaults | null = null;
  
  /**
   * Load default coefficient configs from DB
   */
  async loadDefaultsFromDB(): Promise<Record<string, any>> {
    if (this.defaultsCache && this.defaultsCache.expiresAt > new Date()) {
      return this.defaultsCache.defaults;
    }

    try {
      const { data, error } = await supabase
        .from('acuvital_coefficient_defaults')
        .select('domain, config');

      if (error || !data || data.length === 0) {
        console.warn('⚠️ CoefficientLoader: Failed to load defaults from DB, using neutral fallbacks');
        return NEUTRAL_FALLBACKS;
      }

      const defaults: Record<string, any> = {};
      for (const row of data) {
        defaults[row.domain] = row.config;
      }

      this.defaultsCache = {
        defaults,
        loadedAt: new Date(),
        expiresAt: new Date(Date.now() + CACHE_TTL_MS),
      };

      console.log('✅ CoefficientLoader: Loaded defaults from DB for domains:', Object.keys(defaults).join(', '));
      return defaults;
    } catch {
      return NEUTRAL_FALLBACKS;
    }
  }

  /**
   * Get a specific domain's defaults (sync, from cache)
   */
  private getDefault(domain: string): any {
    if (this.defaultsCache?.defaults[domain]) {
      return this.defaultsCache.defaults[domain];
    }
    return NEUTRAL_FALLBACKS[domain] || {};
  }

  /**
   * Build a LearnedCoefficientBundle from DB defaults
   */
  private buildDefaultBundle(): LearnedCoefficientBundle {
    const hr = this.getDefault('hr');
    const bp = this.getDefault('bp');
    const conf = this.getDefault('confidence');
    const demo = this.getDefault('demographic');

    return {
      coefficient_version: 'AV1-COEF-DB-DEFAULT',
      pipeline_run_id: 'db-default',
      hr_correction_factors: hr.correction_factors || { fitzpatrick: {}, age: {}, gender: {} },
      bp_ptt_coefficients: bp,
      confidence_adjusters: conf,
      demographic_adjustments: demo,
      fairness_validated: false,
      max_subgroup_delta: 0,
      is_active: false,
    };
  }

  /**
   * Get active coefficients for a user
   */
  async getActiveCoefficients(userId: string): Promise<LearnedCoefficientBundle> {
    // Ensure defaults are loaded
    await this.loadDefaultsFromDB();

    if (this.cache && this.cache.userId === userId && this.cache.expiresAt > new Date()) {
      return this.cache.bundle;
    }
    
    const defaultBundle = this.buildDefaultBundle();

    const { data, error } = await supabase
      .from('acuvital_learned_coefficients')
      .select('*')
      .eq('user_id', userId)
      .eq('is_active', true)
      .maybeSingle();
    
    if (error) {
      console.warn('⚠️ CoefficientLoader: DB error, using defaults:', error.message);
      return defaultBundle;
    }
    
    if (!data) {
      console.log('📊 CoefficientLoader: No active coefficients, using DB defaults');
      return defaultBundle;
    }
    
    const rawBpCoeffs = (data.bp_ptt_coefficients || defaultBundle.bp_ptt_coefficients) as unknown as BPPTTCoefficients;
    
    // Safety cap
    if (rawBpCoeffs.systolic_base > 110) rawBpCoeffs.systolic_base = 110;
    if (rawBpCoeffs.diastolic_base > 80) rawBpCoeffs.diastolic_base = 80;
    
    const bundle: LearnedCoefficientBundle = {
      id: data.id,
      coefficient_version: data.coefficient_version,
      pipeline_run_id: data.pipeline_run_id,
      hr_correction_factors: (data.hr_correction_factors || defaultBundle.hr_correction_factors) as unknown as HRCorrectionFactors,
      bp_ptt_coefficients: rawBpCoeffs,
      confidence_adjusters: (data.confidence_adjusters || defaultBundle.confidence_adjusters) as unknown as ConfidenceAdjusters,
      demographic_adjustments: (data.demographic_adjustments || defaultBundle.demographic_adjustments) as unknown as DemographicAdjustments,
      fairness_report: data.fairness_report as any,
      fairness_validated: data.fairness_validated,
      max_subgroup_delta: data.max_subgroup_delta || 0,
      is_active: data.is_active || false,
      deployed_at: data.deployed_at || undefined,
      deployed_by: data.deployed_by || undefined,
      // Extended coefficient domains
      metabolic_coefficients: (data as any).metabolic_coefficients || undefined,
      spo2_coefficients: (data as any).spo2_coefficients || undefined,
      respiratory_coefficients: (data as any).respiratory_coefficients || undefined,
      hrv_coefficients: (data as any).hrv_coefficients || undefined,
      rhythm_coefficients: (data as any).rhythm_coefficients || undefined,
      cphi_weights: (data as any).cphi_weights || undefined,
      trajectory_thresholds: (data as any).trajectory_thresholds || undefined,
      noise_profiles: (data as any).noise_profiles || undefined,
      circadian_coefficients: (data as any).circadian_coefficients || undefined,
      nce_coefficients: (data as any).nce_coefficients || undefined,
    };
    
    this.cache = {
      bundle,
      userId,
      loadedAt: new Date(),
      expiresAt: new Date(Date.now() + CACHE_TTL_MS),
    };
    
    console.log('✅ CoefficientLoader: Loaded active coefficients', bundle.coefficient_version);
    return bundle;
  }
  
  getCachedCoefficients(): LearnedCoefficientBundle {
    if (this.cache && this.cache.expiresAt > new Date()) {
      return this.cache.bundle;
    }
    return this.buildDefaultBundle();
  }
  
  hasTrainedCoefficients(): boolean {
    return !!this.cache?.bundle.coefficient_version && 
           !this.cache.bundle.coefficient_version.includes('DEFAULT');
  }
  
  getCoefficientVersion(): string {
    return this.cache?.bundle.coefficient_version || 'AV1-COEF-DB-DEFAULT';
  }
  
  async refreshCache(userId: string): Promise<LearnedCoefficientBundle> {
    this.cache = null;
    this.defaultsCache = null;
    return this.getActiveCoefficients(userId);
  }
  
  clearCache(): void {
    this.cache = null;
    this.defaultsCache = null;
    console.log('🧹 CoefficientLoader: Cache cleared');
  }
  
  getDefaultCoefficients(): LearnedCoefficientBundle {
    return this.buildDefaultBundle();
  }
  
  getHRCorrectionFactor(
    fitzpatrickType?: string,
    ageGroup?: 'young' | 'middle' | 'senior',
    gender?: 'male' | 'female'
  ): number {
    const coeffs = this.getCachedCoefficients();
    let factor = 1.0;
    
    if (fitzpatrickType && coeffs.hr_correction_factors.fitzpatrick[fitzpatrickType]) {
      factor *= coeffs.hr_correction_factors.fitzpatrick[fitzpatrickType];
    }
    if (ageGroup && coeffs.hr_correction_factors.age[ageGroup]) {
      factor *= coeffs.hr_correction_factors.age[ageGroup];
    }
    if (gender && coeffs.hr_correction_factors.gender[gender]) {
      factor *= coeffs.hr_correction_factors.gender[gender];
    }
    
    return factor;
  }
  
  getBPCoefficients(): BPPTTCoefficients {
    return this.getCachedCoefficients().bp_ptt_coefficients;
  }
  
  getConfidenceAdjusters(): ConfidenceAdjusters {
    return this.getCachedCoefficients().confidence_adjusters;
  }
  
  getCoefficientMode(isCalibrated: boolean): 'active' | 'passive' {
    return isCalibrated ? 'passive' : 'active';
  }
  
  getFrozenLearningRate(): number {
    return 0.001;
  }
  
  getEthnicityAdjustment(ethnicity: string): { hr_offset: number; bp_offset: number } {
    const coeffs = this.getCachedCoefficients();
    return coeffs.demographic_adjustments.ethnicity[ethnicity] || { hr_offset: 0, bp_offset: 0 };
  }
  
  getBMIAdjustment(bmiCategory: 'underweight' | 'normal' | 'overweight' | 'obese'): { bp_offset: number; metabolic_factor: number } {
    const coeffs = this.getCachedCoefficients();
    return coeffs.demographic_adjustments.bmi[bmiCategory] || { bp_offset: 0, metabolic_factor: 1.0 };
  }

  // ═══════════════════════════════════════════════════════════════
  // Extended Coefficient Accessors (new domains)
  // ═══════════════════════════════════════════════════════════════

  getMetabolicCoefficients(): MetabolicCoefficients {
    const trained = this.getCachedCoefficients().metabolic_coefficients;
    if (trained && Object.keys(trained).length > 0) return trained;
    return this.getDefault('metabolic') as MetabolicCoefficients;
  }

  getSpO2Coefficients(): SpO2Coefficients {
    const trained = this.getCachedCoefficients().spo2_coefficients;
    if (trained && Object.keys(trained).length > 0) return trained;
    return this.getDefault('spo2') as SpO2Coefficients;
  }

  getRespiratoryCoefficients(): RespiratoryCoefficients {
    const trained = this.getCachedCoefficients().respiratory_coefficients;
    if (trained && Object.keys(trained).length > 0) return trained;
    return this.getDefault('respiratory') as RespiratoryCoefficients;
  }

  getHRVCoefficients(): HRVCoefficients {
    const trained = this.getCachedCoefficients().hrv_coefficients;
    if (trained && Object.keys(trained).length > 0) return trained;
    return this.getDefault('hrv') as HRVCoefficients;
  }

  getRhythmCoefficients(): RhythmCoefficients {
    const trained = this.getCachedCoefficients().rhythm_coefficients;
    if (trained && Object.keys(trained).length > 0) return trained;
    return this.getDefault('rhythm') as RhythmCoefficients;
  }

  getCPHIWeights(): CPHIWeights {
    const trained = this.getCachedCoefficients().cphi_weights;
    if (trained && Object.keys(trained).length > 0) return trained;
    return this.getDefault('cphi') as CPHIWeights;
  }

  getTrajectoryThresholds(): TrajectoryThresholds {
    const trained = this.getCachedCoefficients().trajectory_thresholds;
    if (trained && Object.keys(trained).length > 0) return trained;
    return this.getDefault('trajectory') as TrajectoryThresholds;
  }

  getCircadianCoefficients(): CircadianCoefficients {
    const trained = this.getCachedCoefficients().circadian_coefficients;
    if (trained && Object.keys(trained).length > 0) return trained;
    return this.getDefault('circadian') as CircadianCoefficients;
  }

  getNCECoefficients(): NCECoefficientBundle | null {
    const trained = this.getCachedCoefficients().nce_coefficients;
    if (trained && typeof trained === 'object' && Object.keys(trained).length > 0) {
      return trained as NCECoefficientBundle;
    }
    return null;
  }
}

// Singleton instance
export const coefficientLoaderService = new CoefficientLoaderService();
export { CoefficientLoaderService };
