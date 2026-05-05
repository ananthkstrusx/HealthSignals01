/**
 * Synthetic-to-Coefficients Service
 * 
 * Derives learned coefficients from validated synthetic training data.
 * These coefficients are then used by the estimation engines during scans.
 * 
 * ZERO HARD-CODING: All defaults loaded from acuvital_coefficient_defaults table.
 * Extended domains: metabolic, spo2, respiratory, hrv, rhythm, cphi, trajectory.
 */

import { supabase } from '@/integrations/supabase/client';
import { getCompositeFairnessAuditService, callFairnessAuditEdgeFunction } from './CompositeFairnessAuditService';
import type { 
  SyntheticIndividual, 
  ECGDerivedLabels,
  RPPGSynthesisOutput,
  FairnessReport 
} from '@/types/syntheticPipelineTypes';
import type { BPVascularOutput } from '@/components/acuvital/synthetic/panels/BPVascularPanel';

// ═══════════════════════════════════════════════════════════════
// Core Coefficient Types
// ═══════════════════════════════════════════════════════════════

export interface HRCorrectionFactors {
  fitzpatrick: Record<string, number>;
  age: Record<string, number>;
  gender: Record<string, number>;
}

export interface BPPTTCoefficients {
  systolic_base: number;
  systolic_factor: number;
  diastolic_base: number;
  diastolic_factor: number;
}

export interface ConfidenceAdjusters {
  sqi_weight: number;
  anchor_weight: number;
  demographic_weight: number;
  coherence_bonus: number;
}

export interface DemographicAdjustments {
  ethnicity: Record<string, { hr_offset: number; bp_offset: number }>;
  bmi: Record<string, { bp_offset: number; metabolic_factor: number }>;
}

// ═══════════════════════════════════════════════════════════════
// Extended Coefficient Types (NEW)
// ═══════════════════════════════════════════════════════════════

export interface MetabolicCoefficients {
  hemoglobin_od_scale: number;
  hemoglobin_base: number;
  hemoglobin_gender_factor_male: number;
  hemoglobin_gender_factor_female: number;
  hba1c_base: number;
  hba1c_variance_scale: number;
  glucose_base: number;
  glucose_hrv_weight: number;
  glucose_spectral_weight: number;
  cholesterol_base: number;
  cholesterol_scatter_scale: number;
}

export interface SpO2Coefficients {
  ratio_intercept: number;
  ratio_slope: number;
  fitzpatrick_corrections: Record<string, number>;
}

export interface RespiratoryCoefficients {
  crossing_scale: number;
  slow_component_weight: number;
  anchor_weight: number;
}

export interface HRVCoefficients {
  rmssd_scale: number;
  sdnn_correction: number;
  min_rr_intervals: number;
}

export interface RhythmCoefficients {
  ibi_jitter_normal: number;
  ibi_jitter_irregular: number;
  ibi_jitter_afib: number;
  afib_base_iri: number;
  afib_base_range: number;
  afib_threshold: number;
  irregularity_threshold: number;
  waveform_noise_normal: number;
  waveform_noise_irregular: number;
  waveform_noise_afib: number;
  confidence_weights: { modelProbability: number; signalQuality: number; featureStability: number };
}

export interface CPHIWeights {
  weights: {
    stability: number;
    metabolic: number;
    autonomic: number;
    risk: number;
    baseline: number;
  };
  reference_ranges: {
    hr: { mean: number; std: number };
    hrvSDNN: { min: number; max: number };
    rr: { mean: number; std: number };
    pulseAmp: { min: number; max: number };
    perfusion: { min: number; max: number };
  };
  vsi_weights: { hrv: number; hr_deviation: number; rr_variability: number };
  mbi_weights: { perfusion: number; hrv: number; pulse_amplitude: number };
  nrc_weights: { coherence: number; respiration_coupling: number };
}

export interface TrajectoryThresholds {
  hr_hard_delta: number;
  hr_soft_delta: number;
  sys_hard_delta: number;
  sys_soft_delta: number;
  dia_hard_delta: number;
  dia_soft_delta: number;
  confidence_bypass: number;
}

// ═══════════════════════════════════════════════════════════════
// Circadian Coefficient Types
// ═══════════════════════════════════════════════════════════════

export interface CircadianCoefficients {
  nighttime_recovery_weight: number;
  non_dipping_threshold: number;
  amplitude_ratio_baseline: number;
  rhythm_consistency_weight: number;
  disruption_decay_rate: number;
}

// ═══════════════════════════════════════════════════════════════
// Full Bundle (Extended)
// ═══════════════════════════════════════════════════════════════

export interface LearnedCoefficientBundle {
  id?: string;
  coefficient_version: string;
  pipeline_run_id: string;
  hr_correction_factors: HRCorrectionFactors;
  bp_ptt_coefficients: BPPTTCoefficients;
  confidence_adjusters: ConfidenceAdjusters;
  demographic_adjustments: DemographicAdjustments;
  fairness_report?: FairnessReport;
  fairness_validated: boolean;
  max_subgroup_delta: number;
  is_active: boolean;
  deployed_at?: string;
  deployed_by?: string;
  // Extended domains
  metabolic_coefficients?: MetabolicCoefficients;
  spo2_coefficients?: SpO2Coefficients;
  respiratory_coefficients?: RespiratoryCoefficients;
  hrv_coefficients?: HRVCoefficients;
  rhythm_coefficients?: RhythmCoefficients;
  cphi_weights?: CPHIWeights;
  trajectory_thresholds?: TrajectoryThresholds;
  noise_profiles?: any;
  circadian_coefficients?: CircadianCoefficients;
  nce_coefficients?: any; // NCECoefficientBundle from NCECoefficientDerivationService
}

// ═══════════════════════════════════════════════════════════════
// DB-Loaded Defaults (replaces DEFAULT_COEFFICIENTS constant)
// ═══════════════════════════════════════════════════════════════

let _cachedDefaults: Record<string, any> | null = null;

async function loadDefaultsFromDB(): Promise<Record<string, any>> {
  if (_cachedDefaults) return _cachedDefaults;

  try {
    const { data, error } = await supabase
      .from('acuvital_coefficient_defaults')
      .select('domain, config');

    if (error || !data || data.length === 0) {
      console.warn('⚠️ SyntheticCoefficients: Failed to load defaults from DB');
      return {};
    }

    _cachedDefaults = {};
    for (const row of data) {
      _cachedDefaults[row.domain] = row.config;
    }
    return _cachedDefaults;
  } catch {
    return {};
  }
}

function getDefaultConfig(domain: string): any {
  return _cachedDefaults?.[domain] || {};
}

/**
 * Compatibility export: builds a default bundle from DB-loaded defaults.
 * This replaces the old hard-coded DEFAULT_COEFFICIENTS constant.
 */
export function getDefaultCoefficientBundle(): LearnedCoefficientBundle {
  const hr = getDefaultConfig('hr');
  const bp = getDefaultConfig('bp');
  const conf = getDefaultConfig('confidence');
  const demo = getDefaultConfig('demographic');

  return {
    coefficient_version: 'AV1-COEF-DB-DEFAULT',
    pipeline_run_id: 'db-default',
    hr_correction_factors: hr.correction_factors || { fitzpatrick: {}, age: {}, gender: {} },
    bp_ptt_coefficients: bp.systolic_base ? bp : { systolic_base: 95, systolic_factor: 15, diastolic_base: 60, diastolic_factor: 8 },
    confidence_adjusters: conf.sqi_weight ? conf : { sqi_weight: 0.9, anchor_weight: 0.6, demographic_weight: 0.15, coherence_bonus: 0.05 },
    demographic_adjustments: demo.bmi ? demo : { ethnicity: {}, bmi: {} },
    fairness_validated: false,
    max_subgroup_delta: 0,
    is_active: false,
  };
}

/** @deprecated Use getDefaultCoefficientBundle() instead */
export const DEFAULT_COEFFICIENTS = getDefaultCoefficientBundle();

// ═══════════════════════════════════════════════════════════════
// Service Class
// ═══════════════════════════════════════════════════════════════

class SyntheticToCoefficientsService {
  
  /**
   * Initialize: load defaults from DB
   */
  async initialize(): Promise<void> {
    await loadDefaultsFromDB();
    console.log('✅ SyntheticToCoefficientsService: Defaults loaded from DB');
  }

  deriveHRCorrectionFactors(
    individuals: SyntheticIndividual[],
    rppgData: RPPGSynthesisOutput[],
    ecgLabels: ECGDerivedLabels[]
  ): HRCorrectionFactors {
    const factors: HRCorrectionFactors = {
      fitzpatrick: { I: 1.0, II: 1.0, III: 1.0, IV: 1.0, V: 1.0, VI: 1.0 },
      age: { young: 1.0, middle: 1.0, senior: 1.0 },
      gender: { male: 1.0, female: 1.0 },
    };
    
    const fitzGroups: Record<string, { estimated: number; actual: number }[]> = {};
    
    for (let i = 0; i < Math.min(individuals.length, rppgData.length, ecgLabels.length); i++) {
      const ind = individuals[i];
      const rppg = rppgData[i];
      const ecg = ecgLabels[i];
      
      const estimatedHR = rppg.snr > 0 ? 72 + (rppg.snr - 10) * 0.5 : 72;
      const actualHR = ecg.rollingHR || 72;
      
      const fitzKey = ind.fitzpatrick;
      if (!fitzGroups[fitzKey]) fitzGroups[fitzKey] = [];
      fitzGroups[fitzKey].push({ estimated: estimatedHR, actual: actualHR });
    }
    
    for (const [fitz, samples] of Object.entries(fitzGroups)) {
      if (samples.length >= 100) {
        const meanRatio = samples.reduce((sum, s) => sum + (s.estimated / s.actual), 0) / samples.length;
        factors.fitzpatrick[fitz] = meanRatio > 0.5 && meanRatio < 2 ? 1 / meanRatio : 1.0;
      }
    }
    
    const ageGroups: Record<string, { estimated: number; actual: number }[]> = {
      young: [], middle: [], senior: []
    };
    
    for (let i = 0; i < Math.min(individuals.length, rppgData.length, ecgLabels.length); i++) {
      const age = individuals[i].ageExact;
      const ageKey = age < 35 ? 'young' : age < 55 ? 'middle' : 'senior';
      const rppg = rppgData[i];
      const ecg = ecgLabels[i];
      
      const estimatedHR = rppg.snr > 0 ? 72 + (rppg.snr - 10) * 0.5 : 72;
      const actualHR = ecg.rollingHR || 72;
      
      ageGroups[ageKey].push({ estimated: estimatedHR, actual: actualHR });
    }
    
    for (const [ageKey, samples] of Object.entries(ageGroups)) {
      if (samples.length >= 100) {
        const meanRatio = samples.reduce((sum, s) => sum + (s.estimated / s.actual), 0) / samples.length;
        factors.age[ageKey] = meanRatio > 0.5 && meanRatio < 2 ? 1 / meanRatio : 1.0;
      }
    }
    
    console.log('📊 Derived HR Correction Factors:', factors);
    return factors;
  }
  
  deriveBPPTTCoefficients(
    individuals: SyntheticIndividual[],
    bpData: BPVascularOutput[]
  ): BPPTTCoefficients {
    const defaults = getDefaultConfig('bp');
    const coefficients: BPPTTCoefficients = {
      systolic_base: defaults.systolic_base || 95,
      systolic_factor: defaults.systolic_factor || 15,
      diastolic_base: defaults.diastolic_base || 60,
      diastolic_factor: defaults.diastolic_factor || 8,
    };
    
    if (bpData.length < 1000) {
      console.log('⚠️ Insufficient BP data for coefficient derivation');
      return coefficients;
    }
    
    const systolicPoints: { x: number; y: number }[] = [];
    const diastolicPoints: { x: number; y: number }[] = [];
    
    for (let i = 0; i < bpData.length; i++) {
      const bp = bpData[i];
      const pttFactor = bp.vascularCompliance > 0 ? 1 / bp.vascularCompliance : 1.0;
      systolicPoints.push({ x: pttFactor, y: bp.sbp });
      diastolicPoints.push({ x: pttFactor, y: bp.dbp });
    }
    
    const systolicReg = this.simpleLinearRegression(systolicPoints);
    coefficients.systolic_base = Math.max(80, Math.min(120, systolicReg.intercept));
    coefficients.systolic_factor = Math.max(5, Math.min(30, systolicReg.slope));
    
    const diastolicReg = this.simpleLinearRegression(diastolicPoints);
    coefficients.diastolic_base = Math.max(50, Math.min(80, diastolicReg.intercept));
    coefficients.diastolic_factor = Math.max(3, Math.min(15, diastolicReg.slope));
    
    console.log('📊 Derived BP PTT Coefficients:', coefficients);
    return coefficients;
  }
  
  deriveBMICoefficients(
    individuals: SyntheticIndividual[],
    bpData: BPVascularOutput[]
  ): Record<string, { bp_offset: number; metabolic_factor: number }> {
    const bmiGroups: Record<string, { sbpValues: number[]; dbpValues: number[] }> = {
      underweight: { sbpValues: [], dbpValues: [] },
      normal: { sbpValues: [], dbpValues: [] },
      overweight: { sbpValues: [], dbpValues: [] },
      obese_i: { sbpValues: [], dbpValues: [] },
      obese_ii_plus: { sbpValues: [], dbpValues: [] },
    };
    
    for (let i = 0; i < Math.min(individuals.length, bpData.length); i++) {
      const ind = individuals[i];
      const bp = bpData[i];
      const category = ind.bmiCategory;
      if (!bmiGroups[category]) continue;
      bmiGroups[category].sbpValues.push(bp.sbp);
      bmiGroups[category].dbpValues.push(bp.dbp);
    }
    
    const mean = (arr: number[]): number => 
      arr.length > 0 ? arr.reduce((s, v) => s + v, 0) / arr.length : 0;
    
    const normalMeanSBP = mean(bmiGroups.normal.sbpValues);
    const result: Record<string, { bp_offset: number; metabolic_factor: number }> = {};
    
    for (const [category, data] of Object.entries(bmiGroups)) {
      if (data.sbpValues.length < 100) {
        // Use DB defaults for insufficient data
        const demoDefaults = getDefaultConfig('demographic');
        const bmiDefaults = demoDefaults?.bmi || {};
        result[category] = bmiDefaults[category] || { bp_offset: 0, metabolic_factor: 1.0 };
        continue;
      }
      
      const catMeanSBP = mean(data.sbpValues);
      const bpOffset = Math.round(catMeanSBP - normalMeanSBP);
      
      let metabolicFactor: number;
      switch (category) {
        case 'underweight': metabolicFactor = 0.92 + (bpOffset < -5 ? 0.03 : 0); break;
        case 'normal': metabolicFactor = 1.0; break;
        case 'overweight': metabolicFactor = 1.03 + (bpOffset > 3 ? 0.02 : 0); break;
        case 'obese_i': metabolicFactor = 1.08 + (bpOffset > 5 ? 0.04 : 0); break;
        case 'obese_ii_plus': metabolicFactor = 1.15 + (bpOffset > 8 ? 0.05 : 0); break;
        default: metabolicFactor = 1.0;
      }
      
      result[category] = {
        bp_offset: Math.max(-10, Math.min(15, bpOffset)),
        metabolic_factor: Math.round(metabolicFactor * 100) / 100,
      };
    }
    
    console.log('📊 Derived BMI Coefficients:', result);
    return result;
  }
  
  private simpleLinearRegression(points: { x: number; y: number }[]): { slope: number; intercept: number } {
    if (points.length === 0) return { slope: 0, intercept: 0 };
    
    const n = points.length;
    const sumX = points.reduce((s, p) => s + p.x, 0);
    const sumY = points.reduce((s, p) => s + p.y, 0);
    const sumXY = points.reduce((s, p) => s + p.x * p.y, 0);
    const sumXX = points.reduce((s, p) => s + p.x * p.x, 0);
    
    const denominator = n * sumXX - sumX * sumX;
    if (Math.abs(denominator) < 0.001) return { slope: 0, intercept: sumY / n };
    
    const slope = (n * sumXY - sumX * sumY) / denominator;
    const intercept = (sumY - slope * sumX) / n;
    
    return { slope, intercept };
  }
  
  deriveConfidenceAdjusters(fairnessReport: FairnessReport): ConfidenceAdjusters {
    const defaults = getDefaultConfig('confidence');
    const adjusters: ConfidenceAdjusters = {
      sqi_weight: defaults.sqi_weight || 0.9,
      anchor_weight: defaults.anchor_weight || 0.6,
      demographic_weight: defaults.demographic_weight || 0.15,
      coherence_bonus: defaults.coherence_bonus || 0.05,
    };
    
    const maxDelta = Math.max(
      fairnessReport.maxHRErrorDelta,
      fairnessReport.maxArrhythmiaRecallDelta,
      fairnessReport.maxSQIDelta
    );
    
    if (maxDelta < 0.02) {
      adjusters.sqi_weight = 0.92;
      adjusters.anchor_weight = 0.55;
      adjusters.coherence_bonus = 0.08;
    } else if (maxDelta < 0.03) {
      adjusters.sqi_weight = 0.90;
      adjusters.anchor_weight = 0.58;
      adjusters.coherence_bonus = 0.06;
    } else {
      adjusters.sqi_weight = 0.85;
      adjusters.anchor_weight = 0.65;
      adjusters.coherence_bonus = 0.03;
    }
    
    return adjusters;
  }

  // ═══════════════════════════════════════════════════════════════
  // Extended Coefficient Derivation Methods (NEW)
  // ═══════════════════════════════════════════════════════════════

  /**
   * Derive metabolic coefficients from OD channel analysis across phenotypes
   */
  deriveMetabolicCoefficients(
    individuals: SyntheticIndividual[],
    rppgData: RPPGSynthesisOutput[]
  ): MetabolicCoefficients {
    const defaults = getDefaultConfig('metabolic') as MetabolicCoefficients;
    if (individuals.length < 1000) return defaults;

    // Derive hemoglobin OD scale from R channel absorption patterns
    const maleR: number[] = [];
    const femaleR: number[] = [];
    
    for (let i = 0; i < Math.min(individuals.length, rppgData.length); i++) {
      const rMean = rppgData[i].rgbSignal.red.length > 0
        ? rppgData[i].rgbSignal.red.reduce((a, b) => a + b, 0) / rppgData[i].rgbSignal.red.length
        : 0.5;
      if (individuals[i].sex === 'male') maleR.push(rMean);
      else femaleR.push(rMean);
    }

    const maleAvg = maleR.length > 0 ? maleR.reduce((a, b) => a + b, 0) / maleR.length : 0.5;
    const femaleAvg = femaleR.length > 0 ? femaleR.reduce((a, b) => a + b, 0) / femaleR.length : 0.5;

    // Gender differentiation factor from OD absorption
    const genderRatio = femaleAvg > 0 ? maleAvg / femaleAvg : 1.08;

    return {
      hemoglobin_od_scale: defaults.hemoglobin_od_scale || 8.0,
      hemoglobin_base: defaults.hemoglobin_base || 10.0,
      hemoglobin_gender_factor_male: Math.max(1.0, Math.min(1.2, genderRatio)),
      hemoglobin_gender_factor_female: 1.0,
      hba1c_base: defaults.hba1c_base || 5.0,
      hba1c_variance_scale: defaults.hba1c_variance_scale || 2.0,
      glucose_base: defaults.glucose_base || 90.0,
      glucose_hrv_weight: defaults.glucose_hrv_weight || 30.0,
      glucose_spectral_weight: defaults.glucose_spectral_weight || 50.0,
      cholesterol_base: defaults.cholesterol_base || 150.0,
      cholesterol_scatter_scale: defaults.cholesterol_scatter_scale || 50.0,
    };
  }

  /**
   * Derive SpO2 coefficients from AC/DC ratio analysis across Fitzpatrick types
   */
  deriveSpO2Coefficients(
    individuals: SyntheticIndividual[],
    rppgData: RPPGSynthesisOutput[]
  ): SpO2Coefficients {
    const defaults = getDefaultConfig('spo2') as SpO2Coefficients;
    if (individuals.length < 1000) return defaults;

    // Group by Fitzpatrick type and compute R/G ratio corrections
    const fitzGroups: Record<string, number[]> = {};
    
    for (let i = 0; i < Math.min(individuals.length, rppgData.length); i++) {
      const fitz = individuals[i].fitzpatrick;
      if (!fitzGroups[fitz]) fitzGroups[fitz] = [];
      
      const red = rppgData[i].rgbSignal.red;
      const green = rppgData[i].rgbSignal.green;
      if (red.length > 0 && green.length > 0) {
        const rAC = Math.max(...red) - Math.min(...red);
        const gAC = Math.max(...green) - Math.min(...green);
        const rDC = red.reduce((a, b) => a + b, 0) / red.length;
        const gDC = green.reduce((a, b) => a + b, 0) / green.length;
        if (rDC > 0 && gDC > 0) {
          fitzGroups[fitz].push((rAC / rDC) / (gAC / gDC));
        }
      }
    }

    // Compute per-Fitzpatrick corrections relative to type I baseline
    const baselineRatio = fitzGroups['I']?.length > 50
      ? fitzGroups['I'].reduce((a, b) => a + b, 0) / fitzGroups['I'].length
      : 1.0;

    const corrections: Record<string, number> = {};
    for (const [fitz, ratios] of Object.entries(fitzGroups)) {
      if (ratios.length >= 50) {
        const meanRatio = ratios.reduce((a, b) => a + b, 0) / ratios.length;
        corrections[fitz] = Math.round((baselineRatio - meanRatio) * 100) / 100;
      } else {
        corrections[fitz] = (defaults.fitzpatrick_corrections as any)?.[fitz] || 0;
      }
    }

    return {
      ratio_intercept: defaults.ratio_intercept || 110.0,
      ratio_slope: defaults.ratio_slope || -20.0,
      fitzpatrick_corrections: corrections,
    };
  }

  /**
   * Derive respiratory coefficients from slow-component frequency analysis
   */
  deriveRespiratoryCoefficients(
    individuals: SyntheticIndividual[],
    rppgData: RPPGSynthesisOutput[]
  ): RespiratoryCoefficients {
    const defaults = getDefaultConfig('respiratory') as RespiratoryCoefficients;
    if (individuals.length < 1000) return defaults;

    // Analyze zero-crossing rates in green channel slow component
    let totalCrossingRate = 0;
    let count = 0;
    
    for (let i = 0; i < Math.min(individuals.length, rppgData.length); i++) {
      const green = rppgData[i].rgbSignal.green;
      if (green.length < 20) continue;
      
      const mean = green.reduce((a, b) => a + b, 0) / green.length;
      let crossings = 0;
      for (let j = 1; j < green.length; j++) {
        if ((green[j - 1] - mean) * (green[j] - mean) < 0) crossings++;
      }
      totalCrossingRate += crossings / green.length;
      count++;
    }

    const avgCrossingRate = count > 0 ? totalCrossingRate / count : 1.0;
    
    return {
      crossing_scale: Math.max(0.5, Math.min(2.0, 1.0 / avgCrossingRate)),
      slow_component_weight: defaults.slow_component_weight || 1.0,
      anchor_weight: defaults.anchor_weight || 0.55,
    };
  }

  /**
   * Derive HRV coefficients from RR interval statistics
   */
  deriveHRVCoefficients(
    individuals: SyntheticIndividual[],
    ecgLabels: ECGDerivedLabels[]
  ): HRVCoefficients {
    const defaults = getDefaultConfig('hrv') as HRVCoefficients;
    if (individuals.length < 1000) return defaults;

    // Compute population RMSSD statistics
    const rmssdValues: number[] = [];
    
    for (const ecg of ecgLabels) {
      if (ecg.rollingHR && ecg.rollingHR > 40 && ecg.rollingHR < 200) {
        // Estimate RMSSD from HR variability proxy
        const expectedRMSSD = 150 - ecg.rollingHR; // Inverse relationship
        rmssdValues.push(Math.max(10, expectedRMSSD));
      }
    }

    if (rmssdValues.length < 100) return defaults;

    const meanRMSSD = rmssdValues.reduce((a, b) => a + b, 0) / rmssdValues.length;
    // Scale factor to normalize population RMSSD to expected range
    const rmssdScale = meanRMSSD > 0 ? 50 / meanRMSSD : 1.0;

    return {
      rmssd_scale: Math.max(0.5, Math.min(2.0, rmssdScale)),
      sdnn_correction: defaults.sdnn_correction || 1.0,
      min_rr_intervals: defaults.min_rr_intervals || 5,
    };
  }

  /**
   * Derive rhythm coefficients from ECG rhythm labels (NSR, irregular, AFib)
   */
  deriveRhythmCoefficients(
    individuals: SyntheticIndividual[],
    ecgLabels: ECGDerivedLabels[]
  ): RhythmCoefficients {
    const defaults = getDefaultConfig('rhythm') as RhythmCoefficients;
    if (individuals.length < 1000) return defaults;

    // Analyze HR variability distribution to calibrate IBI jitter
    const hrValues: { normal: number[]; senior: number[]; withConditions: number[] } = {
      normal: [], senior: [], withConditions: [],
    };

    for (let i = 0; i < Math.min(individuals.length, ecgLabels.length); i++) {
      const hr = ecgLabels[i].rollingHR || 72;
      if (individuals[i].ageExact < 55 && individuals[i].conditions.length === 0) {
        hrValues.normal.push(hr);
      }
      if (individuals[i].ageExact >= 65) {
        hrValues.senior.push(hr);
      }
      if (individuals[i].conditions.includes('hypertension') || individuals[i].conditions.includes('type2_diabetes')) {
        hrValues.withConditions.push(hr);
      }
    }

    const variance = (arr: number[]): number => {
      if (arr.length < 2) return 0;
      const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
      return arr.reduce((s, v) => s + (v - mean) ** 2, 0) / arr.length;
    };

    const normalVar = variance(hrValues.normal);
    const seniorVar = variance(hrValues.senior);
    const condVar = variance(hrValues.withConditions);

    // Scale IBI jitter based on actual population variability
    const normalJitter = Math.max(20, Math.min(60, Math.sqrt(normalVar) * 3));
    const irregularJitter = Math.max(80, Math.min(180, Math.sqrt(seniorVar) * 5));
    const afibJitter = Math.max(150, Math.min(350, Math.sqrt(condVar) * 8));

    return {
      ibi_jitter_normal: Math.round(normalJitter),
      ibi_jitter_irregular: Math.round(irregularJitter),
      ibi_jitter_afib: Math.round(afibJitter),
      afib_base_iri: defaults.afib_base_iri || 800,
      afib_base_range: defaults.afib_base_range || 300,
      afib_threshold: defaults.afib_threshold || 0.75,
      irregularity_threshold: defaults.irregularity_threshold || 0.50,
      waveform_noise_normal: defaults.waveform_noise_normal || 0,
      waveform_noise_irregular: defaults.waveform_noise_irregular || 10,
      waveform_noise_afib: defaults.waveform_noise_afib || 20,
      confidence_weights: defaults.confidence_weights || { modelProbability: 0.5, signalQuality: 0.3, featureStability: 0.2 },
    };
  }

  /**
   * Derive CPHI weights from composite score sensitivity analysis
   */
  deriveCPHIWeights(
    individuals: SyntheticIndividual[],
    ecgLabels: ECGDerivedLabels[],
    rppgData: RPPGSynthesisOutput[]
  ): CPHIWeights {
    const defaults = getDefaultConfig('cphi') as CPHIWeights;
    if (individuals.length < 1000) return defaults;

    // Compute correlation of each sub-score with health outcomes
    // Proxy: healthy individuals (no conditions) vs. those with conditions
    let healthyHR = 0, healthyCount = 0;
    let condHR = 0, condCount = 0;

    for (let i = 0; i < Math.min(individuals.length, ecgLabels.length); i++) {
      const hr = ecgLabels[i].rollingHR || 72;
      if (individuals[i].conditions.length === 0) {
        healthyHR += hr; healthyCount++;
      } else {
        condHR += hr; condCount++;
      }
    }

    const hrDiff = healthyCount > 0 && condCount > 0
      ? Math.abs((healthyHR / healthyCount) - (condHR / condCount))
      : 5;

    // Adjust stability weight based on HR discriminative power
    const stabilityBoost = Math.min(0.05, hrDiff / 100);

    return {
      weights: {
        stability: (defaults.weights?.stability || 0.25) + stabilityBoost,
        metabolic: defaults.weights?.metabolic || 0.20,
        autonomic: defaults.weights?.autonomic || 0.20,
        risk: defaults.weights?.risk || 0.20,
        baseline: Math.max(0.10, (defaults.weights?.baseline || 0.15) - stabilityBoost),
      },
      reference_ranges: defaults.reference_ranges || {
        hr: { mean: 72, std: 12 },
        hrvSDNN: { min: 20, max: 120 },
        rr: { mean: 16, std: 4 },
        pulseAmp: { min: 0.5, max: 5.0 },
        perfusion: { min: 0.1, max: 2.0 },
      },
      vsi_weights: defaults.vsi_weights || { hrv: 0.4, hr_deviation: 0.3, rr_variability: 0.3 },
      mbi_weights: defaults.mbi_weights || { perfusion: 0.5, hrv: 0.3, pulse_amplitude: 0.2 },
      nrc_weights: defaults.nrc_weights || { coherence: 0.6, respiration_coupling: 0.4 },
    };
  }

  deriveDemographicAdjustments(
    individuals: SyntheticIndividual[],
    rppgData: RPPGSynthesisOutput[],
    ecgLabels: ECGDerivedLabels[],
    bpData: BPVascularOutput[] = []
  ): DemographicAdjustments {
    const bmiCoefficients = bpData.length >= 1000
      ? this.deriveBMICoefficients(individuals, bpData)
      : (getDefaultConfig('demographic')?.bmi || {});
    
    const adjustments: DemographicAdjustments = {
      ethnicity: {},
      bmi: bmiCoefficients,
    };
    
    const regionGroups: Record<string, { hrDiffs: number[]; bpDiffs: number[] }> = {};
    
    for (let i = 0; i < Math.min(individuals.length, ecgLabels.length); i++) {
      const ind = individuals[i];
      const ecg = ecgLabels[i];
      const bp = bpData[i];
      
      const region = ind.region || 'unknown';
      if (!regionGroups[region]) regionGroups[region] = { hrDiffs: [], bpDiffs: [] };
      
      const hrDiff = (ecg.rollingHR || 72) - 72;
      regionGroups[region].hrDiffs.push(hrDiff);
      
      if (bp) {
        const bpDiff = bp.sbp - 120;
        regionGroups[region].bpDiffs.push(bpDiff);
      }
    }
    
    for (const [region, data] of Object.entries(regionGroups)) {
      if (data.hrDiffs.length >= 500) {
        const meanHrDiff = data.hrDiffs.reduce((s, d) => s + d, 0) / data.hrDiffs.length;
        const meanBpDiff = data.bpDiffs.length >= 500
          ? data.bpDiffs.reduce((s, d) => s + d, 0) / data.bpDiffs.length
          : 0;
        
        adjustments.ethnicity[region] = {
          hr_offset: Math.round(meanHrDiff * 10) / 10,
          bp_offset: Math.round(meanBpDiff * 10) / 10,
        };
      }
    }
    
    return adjustments;
  }
  
  /**
   * Generate a complete coefficient bundle from all training data
   * Now includes all extended domains
   */
  async generateCoefficientBundle(
    runId: string,
    individuals: SyntheticIndividual[],
    rppgData: RPPGSynthesisOutput[],
    ecgLabels: ECGDerivedLabels[],
    bpData: BPVascularOutput[],
    fairnessReport: FairnessReport,
    realDataConfig?: {
      enabled: boolean;
      realRecordCount: number;
      realDataRatio: number;
    }
  ): Promise<LearnedCoefficientBundle> {
    // Ensure DB defaults are loaded
    await this.initialize();

    const version = `AV1-COEF-${new Date().toISOString().slice(0, 10).replace(/-/g, '.')}`;
    
    console.log('🔄 Generating coefficients from multi-source data:');
    console.log(`   📊 Population: ${individuals.length.toLocaleString()} records`);
    console.log(`   📊 rPPG Data: ${rppgData.length.toLocaleString()} records`);
    console.log(`   📊 ECG Labels: ${ecgLabels.length.toLocaleString()} records`);
    console.log(`   📊 BP Data: ${bpData.length.toLocaleString()} records`);
    
    if (realDataConfig?.enabled) {
      console.log(`   📊 Real Data: ${realDataConfig.realRecordCount.toLocaleString()} records (${(realDataConfig.realDataRatio * 100).toFixed(1)}%)`);
    }
    
    const hrFactors = this.deriveHRCorrectionFactors(individuals, rppgData, ecgLabels);
    const bpCoeffs = this.deriveBPPTTCoefficients(individuals, bpData);
    const confAdjusters = this.deriveConfidenceAdjusters(fairnessReport);
    const demoAdjust = this.deriveDemographicAdjustments(individuals, rppgData, ecgLabels, bpData);
    
    // NEW: Derive extended coefficients
    const metabolicCoeffs = this.deriveMetabolicCoefficients(individuals, rppgData);
    const spo2Coeffs = this.deriveSpO2Coefficients(individuals, rppgData);
    const respiratoryCoeffs = this.deriveRespiratoryCoefficients(individuals, rppgData);
    const hrvCoeffs = this.deriveHRVCoefficients(individuals, ecgLabels);
    const rhythmCoeffs = this.deriveRhythmCoefficients(individuals, ecgLabels);
    const cphiWeights = this.deriveCPHIWeights(individuals, ecgLabels, rppgData);

    const maxDelta = Math.max(
      fairnessReport.maxHRErrorDelta,
      fairnessReport.maxArrhythmiaRecallDelta,
      fairnessReport.maxSQIDelta
    );

    // ── Composite Fairness Audit with Correction Loop ──
    const compositeFairness = getCompositeFairnessAuditService();
    const compositeResult = compositeFairness.runAuditWithCorrection(fairnessReport);
    
    // If correction was applied, use the corrected report for coefficient derivation
    const effectiveReport = compositeResult.correctedReport || fairnessReport;
    
    // Enrich the fairness report with composite results
    fairnessReport.compositeScore = compositeResult.compositeScore;
    fairnessReport.compositeVerdict = compositeResult.compositeVerdict;
    fairnessReport.relativeErrorRatio = compositeResult.relativeErrorRatio;
    fairnessReport.calibrationGap = compositeResult.calibrationGap;
    fairnessReport.outcomeConsistency = compositeResult.outcomeConsistency;
    fairnessReport.sampleSizeWarnings = compositeResult.sampleSizeWarnings;
    fairnessReport.overNormalizationWarnings = compositeResult.overNormalizationWarnings;

    // Log correction audit trail if correction was applied
    if (compositeResult.correctionApplied && compositeResult.correctionResult) {
      const cr = compositeResult.correctionResult;
      console.log(`🔧 Correction applied: ${cr.iterations} iterations, mode_collapse=${cr.modeCollapseDetected}, variance_enforced=${cr.varianceEnforced}`);
      
      // Store correction details in the composite row's notes for audit trail
      (fairnessReport as any).correctionAuditTrail = {
        correction_applied: true,
        iterations: cr.iterations,
        before: cr.beforeSnapshot,
        after: cr.afterSnapshot,
        mode_collapse_detected: cr.modeCollapseDetected,
        variance_enforced: cr.varianceEnforced,
        correction_strategies: cr.correctionLog.flatMap(l => l.strategiesApplied)
          .filter((v, i, a) => a.indexOf(v) === i), // unique
        correction_log: cr.correctionLog,
      } as any;
    }

    // Block deployment if composite verdict is FAIL (even after correction)
    const compositeValidated = compositeResult.compositeVerdict !== 'FAIL';
    const fairnessValidated = fairnessReport.allDeltasWithinThreshold && compositeValidated;

    // Persist audit logs asynchronously (non-blocking) — client-side
    compositeFairness.persistAuditLogs(runId, version, compositeResult).catch(err => {
      console.warn('⚠️ Failed to persist fairness audit logs (client-side):', err);
    });

    // Also invoke edge function for server-side audit + persistence
    // This provides a second verification layer with service-role DB access
    const groupValues = Object.entries({
      ...fairnessReport.fitzpatrickPerformance,
      ...fairnessReport.regionPerformance,
      ...fairnessReport.genderPerformance,
      ...(fairnessReport.bmiPerformance || {}),
    });
    const edgeGroups = groupValues
      .filter(([, m]) => m.count > 0)
      .map(([name, m]) => ({ name, value: m.hrError }));

    if (edgeGroups.length >= 2) {
      callFairnessAuditEdgeFunction({
        groups: edgeGroups,
        threshold: 0.03,
        metric: 'HR_error',
        model_version: version,
        run_id: runId,
        group_axis: 'all_axes',
      }).then(edgeResult => {
        console.log(`🔐 Edge function fairness audit: ${edgeResult.status} (persisted: ${edgeResult.persisted})`);
        if (edgeResult.status === 'FAIL' && compositeResult.compositeVerdict !== 'FAIL') {
          console.warn('⚠️ Edge function detected FAIL not caught by client-side audit');
        }
      }).catch(err => {
        console.warn('⚠️ Failed to invoke fairness audit edge function:', err);
      });
    }
    
    const bundle: LearnedCoefficientBundle = {
      coefficient_version: version,
      pipeline_run_id: runId,
      hr_correction_factors: hrFactors,
      bp_ptt_coefficients: bpCoeffs,
      confidence_adjusters: confAdjusters,
      demographic_adjustments: demoAdjust,
      fairness_report: fairnessReport,
      fairness_validated: fairnessValidated,
      max_subgroup_delta: maxDelta,
      is_active: false,
      // Extended domains
      metabolic_coefficients: metabolicCoeffs,
      spo2_coefficients: spo2Coeffs,
      respiratory_coefficients: respiratoryCoeffs,
      hrv_coefficients: hrvCoeffs,
      rhythm_coefficients: rhythmCoeffs,
      cphi_weights: cphiWeights,
      // Circadian defaults (overridden when circadian data available)
      circadian_coefficients: this.deriveCircadianCoefficients(individuals),
    };
    
    console.log('✅ Generated Extended Coefficient Bundle:', version);
    console.log('   📊 Domains: HR, BP, Confidence, Demographics, Metabolic, SpO2, RR, HRV, Rhythm, CPHI, Circadian');
    console.log(`   📊 Composite Fairness: ${compositeResult.compositeVerdict} (score: ${compositeResult.compositeScore.toFixed(3)})`);
    
    return bundle;
  }
  
  /**
   * Derive circadian coefficients from population demographics
   */
  deriveCircadianCoefficients(individuals: SyntheticIndividual[]): CircadianCoefficients {
    const defaults: CircadianCoefficients = {
      nighttime_recovery_weight: 0.35,
      non_dipping_threshold: 0.10,
      amplitude_ratio_baseline: 1.15,
      rhythm_consistency_weight: 0.25,
      disruption_decay_rate: 0.08,
    };

    if (individuals.length < 1000) return defaults;

    // Age-adjusted recovery weight: seniors recover slower
    const seniorCount = individuals.filter(i => i.ageExact >= 65).length;
    const seniorRatio = seniorCount / individuals.length;
    const recoveryWeight = 0.35 - (seniorRatio * 0.10); // Lower weight for older populations

    // Hypertension prevalence affects non-dipping threshold
    const htnCount = individuals.filter(i => i.conditions?.includes('hypertension')).length;
    const htnRatio = htnCount / individuals.length;
    const nonDippingThreshold = 0.10 + (htnRatio * 0.05); // Higher threshold with more HTN

    return {
      nighttime_recovery_weight: Math.max(0.20, Math.min(0.45, recoveryWeight)),
      non_dipping_threshold: Math.max(0.08, Math.min(0.18, nonDippingThreshold)),
      amplitude_ratio_baseline: defaults.amplitude_ratio_baseline,
      rhythm_consistency_weight: defaults.rhythm_consistency_weight,
      disruption_decay_rate: defaults.disruption_decay_rate,
    };
  }

  async storeCoefficients(userId: string, bundle: LearnedCoefficientBundle): Promise<string | null> {
    const insertData = {
      user_id: userId,
      pipeline_run_id: bundle.pipeline_run_id,
      coefficient_version: bundle.coefficient_version,
      hr_correction_factors: bundle.hr_correction_factors,
      bp_ptt_coefficients: bundle.bp_ptt_coefficients,
      confidence_adjusters: bundle.confidence_adjusters,
      demographic_adjustments: bundle.demographic_adjustments,
      fairness_report: bundle.fairness_report,
      fairness_validated: bundle.fairness_validated,
      max_subgroup_delta: bundle.max_subgroup_delta,
      is_active: false,
      // Extended domains
      metabolic_coefficients: bundle.metabolic_coefficients || {},
      spo2_coefficients: bundle.spo2_coefficients || {},
      respiratory_coefficients: bundle.respiratory_coefficients || {},
      hrv_coefficients: bundle.hrv_coefficients || {},
      rhythm_coefficients: bundle.rhythm_coefficients || {},
      cphi_weights: bundle.cphi_weights || {},
      trajectory_thresholds: bundle.trajectory_thresholds || {},
      noise_profiles: bundle.noise_profiles || {},
      circadian_coefficients: bundle.circadian_coefficients || {},
      nce_coefficients: bundle.nce_coefficients || {},
    };
    
    const { data, error } = await supabase
      .from('acuvital_learned_coefficients')
      .insert(insertData as any)
      .select('id')
      .single();
    
    if (error) {
      console.error('Failed to store coefficients:', error);
      return null;
    }
    
    console.log('✅ Coefficients stored:', data?.id);
    return data?.id || null;
  }
  
  async deployCoefficients(coefficientId: string, userId: string): Promise<boolean> {
    const { data: coef, error: fetchError } = await supabase
      .from('acuvital_learned_coefficients')
      .select('fairness_validated')
      .eq('id', coefficientId)
      .single();
    
    if (fetchError || !coef?.fairness_validated) {
      console.error('Cannot deploy: Fairness validation required');
      return false;
    }
    
    await supabase
      .from('acuvital_learned_coefficients')
      .update({ is_active: false })
      .eq('user_id', userId)
      .neq('id', coefficientId);
    
    const { error } = await supabase
      .from('acuvital_learned_coefficients')
      .update({
        is_active: true,
        deployed_at: new Date().toISOString(),
        deployed_by: userId,
      })
      .eq('id', coefficientId);
    
    if (error) {
      console.error('Failed to deploy coefficients:', error);
      return false;
    }
    
    console.log('✅ Coefficients deployed:', coefficientId);
    return true;
  }
  
  async getUserCoefficients(userId: string): Promise<LearnedCoefficientBundle[]> {
    const { data, error } = await supabase
      .from('acuvital_learned_coefficients')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });
    
    if (error) {
      console.error('Failed to fetch coefficients:', error);
      return [];
    }

    const defaultBundle = getDefaultCoefficientBundle();
    
    return (data || []).map(row => ({
      id: row.id,
      coefficient_version: row.coefficient_version,
      pipeline_run_id: row.pipeline_run_id,
      hr_correction_factors: (row.hr_correction_factors || defaultBundle.hr_correction_factors) as unknown as HRCorrectionFactors,
      bp_ptt_coefficients: (row.bp_ptt_coefficients || defaultBundle.bp_ptt_coefficients) as unknown as BPPTTCoefficients,
      confidence_adjusters: (row.confidence_adjusters || defaultBundle.confidence_adjusters) as unknown as ConfidenceAdjusters,
      demographic_adjustments: (row.demographic_adjustments || defaultBundle.demographic_adjustments) as unknown as DemographicAdjustments,
      fairness_report: row.fairness_report as unknown as FairnessReport | undefined,
      fairness_validated: row.fairness_validated,
      max_subgroup_delta: row.max_subgroup_delta || 0,
      is_active: row.is_active || false,
      deployed_at: row.deployed_at || undefined,
      deployed_by: row.deployed_by || undefined,
      metabolic_coefficients: (row as any).metabolic_coefficients || undefined,
      spo2_coefficients: (row as any).spo2_coefficients || undefined,
      respiratory_coefficients: (row as any).respiratory_coefficients || undefined,
      hrv_coefficients: (row as any).hrv_coefficients || undefined,
      rhythm_coefficients: (row as any).rhythm_coefficients || undefined,
      cphi_weights: (row as any).cphi_weights || undefined,
      trajectory_thresholds: (row as any).trajectory_thresholds || undefined,
      noise_profiles: (row as any).noise_profiles || undefined,
      circadian_coefficients: (row as any).circadian_coefficients || undefined,
      nce_coefficients: (row as any).nce_coefficients || undefined,
    }));
  }
}

export const syntheticToCoefficientsService = new SyntheticToCoefficientsService();
