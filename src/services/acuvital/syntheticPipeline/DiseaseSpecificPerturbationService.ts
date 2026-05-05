/**
 * Disease-Specific Perturbation Service
 * 
 * Applies physiological perturbations to synthetic signals based on clinical conditions.
 * This is SEPARATE from sensor noise (RealisticNoiseInjectionService) — these are
 * disease-level physiological effects, not measurement artifacts.
 * 
 * 14 clinical conditions × 8 signal domains = comprehensive perturbation matrix.
 * Comorbidity effects compound multiplicatively with physiological ceiling clamps.
 */

import { SeededRandom } from '@/services/vitalfusion/syntheticSeededRandom';
import type {
  SyntheticIndividual,
  ClinicalCondition,
  DiseaseNoiseProfile,
  ECGGroundTruth,
  RPPGSynthesisOutput,
  BPVascularData,
  CircadianTimeSeries,
} from '@/types/syntheticPipelineTypes';
import { DISEASE_NOISE_PROFILES } from '@/types/syntheticPipelineTypes';

// ═══════════════════════════════════════════════════════════════
// Physiological ceiling clamps (safety)
// ═══════════════════════════════════════════════════════════════

const PHYSIOLOGICAL_CLAMPS = {
  hrMin: 30,
  hrMax: 200,
  spo2Min: 70,
  spo2Max: 100,
  sbpMin: 70,
  sbpMax: 220,
  dbpMin: 40,
  dbpMax: 130,
  rrMin: 6,
  rrMax: 40,
  sqiMin: 0,
  sqiMax: 1,
} as const;

// ═══════════════════════════════════════════════════════════════
// Disease Perturbation Result Types
// ═══════════════════════════════════════════════════════════════

export interface ECGPerturbationResult {
  hrShift: number;
  rrIrregularity: number;
  sdnnScale: number;
  rmssdScale: number;
  qrsWidening: number;
  qtProlongation: number;
  pWaveAbsent: boolean;
  rhythmOverride: 'brady' | 'tachy' | 'afib' | null;
}

export interface RPPGPerturbationResult {
  spo2Baseline: number;
  amplitudeScale: number;
  sqiPenalty: number;
  sweatNoiseScale: number;
}

export interface BPPerturbationResult {
  sbpShift: number;
  dbpShift: number;
  stiffnessScale: number;
  pulsePressureWidening: number;
}

export interface CircadianPerturbationResult {
  amplitudeScale: number;
  isNonDipper: boolean;
  disruptionLevel: number;
  nocturnalEpisodes: boolean;
}

export interface RespiratoryPerturbationResult {
  rrShift: number;
  irregularity: number;
  cheyneStokesProbability: number;
}

export interface NeuroPerturbationResult {
  stressScale: number;
  tremorScale: number;
}

export interface PhysioTracePerturbationResult {
  trajectoryBias: 'stable' | 'declining' | 'erratic' | 'acute_dip' | 'slow_drift' | 'stable_low';
}

export interface CompletePerturbationResult {
  ecg: ECGPerturbationResult;
  rppg: RPPGPerturbationResult;
  bp: BPPerturbationResult;
  circadian: CircadianPerturbationResult;
  respiratory: RespiratoryPerturbationResult;
  neuro: NeuroPerturbationResult;
  physiotrace: PhysioTracePerturbationResult;
  conditionsApplied: ClinicalCondition[];
  comorbidityCount: number;
}

// ═══════════════════════════════════════════════════════════════
// Main Service
// ═══════════════════════════════════════════════════════════════

export class DiseaseSpecificPerturbationService {
  
  /**
   * Compute the complete perturbation profile for an individual based on their conditions.
   * Effects compound multiplicatively for comorbidities with ceiling clamps.
   */
  computePerturbations(individual: SyntheticIndividual, rng: SeededRandom): CompletePerturbationResult {
    const conditions = individual.conditions;
    
    if (conditions.length === 0) {
      return this.neutralResult();
    }

    // Gather profiles for all conditions
    const profiles = conditions.map(c => DISEASE_NOISE_PROFILES[c]).filter(Boolean);
    
    return {
      ecg: this.computeECGPerturbation(profiles, rng),
      rppg: this.computeRPPGPerturbation(profiles, rng),
      bp: this.computeBPPerturbation(profiles, rng),
      circadian: this.computeCircadianPerturbation(profiles, rng),
      respiratory: this.computeRespiratoryPerturbation(profiles, rng),
      neuro: this.computeNeuroPerturbation(profiles, rng),
      physiotrace: this.computePhysioTracePerturbation(profiles),
      conditionsApplied: conditions,
      comorbidityCount: conditions.length,
    };
  }

  /**
   * Apply ECG perturbations to RR intervals in-place
   */
  applyToECG(ecg: ECGGroundTruth, perturbation: ECGPerturbationResult, rng: SeededRandom): void {
    // Apply HR shift via RR interval scaling
    if (perturbation.hrShift !== 0) {
      const scale = 60000 / (60000 / this.avgRR(ecg.rrIntervals) + perturbation.hrShift);
      const ratio = scale / this.avgRR(ecg.rrIntervals);
      for (let i = 0; i < ecg.rrIntervals.length; i++) {
        ecg.rrIntervals[i] = Math.round(ecg.rrIntervals[i] * ratio);
      }
    }

    // Apply RR irregularity (AFib-like)
    if (perturbation.rrIrregularity > 0) {
      for (let i = 0; i < ecg.rrIntervals.length; i++) {
        const jitter = rng.gaussian(0, ecg.rrIntervals[i] * perturbation.rrIrregularity);
        ecg.rrIntervals[i] = Math.max(
          PHYSIOLOGICAL_CLAMPS.hrMax > 0 ? Math.round(60000 / PHYSIOLOGICAL_CLAMPS.hrMax) : 300,
          Math.min(Math.round(60000 / PHYSIOLOGICAL_CLAMPS.hrMin), Math.round(ecg.rrIntervals[i] + jitter))
        );
      }
    }

    // Apply morphology changes
    if (perturbation.qrsWidening > 0) {
      ecg.qrsDuration = Math.round(ecg.qrsDuration * (1 + perturbation.qrsWidening));
    }
    if (perturbation.qtProlongation > 0) {
      ecg.qtInterval = Math.round(ecg.qtInterval * (1 + perturbation.qtProlongation));
      ecg.qtcInterval = Math.round(ecg.qtcInterval * (1 + perturbation.qtProlongation));
    }
  }

  /**
   * Apply rPPG perturbations to synthesis output
   */
  applyToRPPG(rppg: RPPGSynthesisOutput, perturbation: RPPGPerturbationResult, rng: SeededRandom): void {
    // Apply SQI penalty
    rppg.sqi = Math.max(PHYSIOLOGICAL_CLAMPS.sqiMin, rppg.sqi - perturbation.sqiPenalty);

    // Apply amplitude scaling to RGB signals
    if (perturbation.amplitudeScale !== 1.0) {
      const scale = perturbation.amplitudeScale;
      for (let i = 0; i < rppg.rgbSignal.green.length; i++) {
        rppg.rgbSignal.red[i] *= scale;
        rppg.rgbSignal.green[i] *= scale;
        rppg.rgbSignal.blue[i] *= scale;
      }
      for (let i = 0; i < rppg.cheekSignal.length; i++) {
        rppg.cheekSignal[i] *= scale;
      }
      for (let i = 0; i < rppg.foreheadSignal.length; i++) {
        rppg.foreheadSignal[i] *= scale;
      }
    }

    // Apply sweat/diaphoresis noise (hypoglycemia)
    if (perturbation.sweatNoiseScale > 0) {
      for (let i = 0; i < rppg.rgbSignal.green.length; i++) {
        rppg.rgbSignal.green[i] += rng.gaussian(0, 0.02 * perturbation.sweatNoiseScale);
      }
    }
  }

  /**
   * Apply BP perturbations
   */
  applyToBP(bp: BPVascularData, perturbation: BPPerturbationResult): void {
    bp.systolicBP = this.clamp(bp.systolicBP + perturbation.sbpShift, PHYSIOLOGICAL_CLAMPS.sbpMin, PHYSIOLOGICAL_CLAMPS.sbpMax);
    bp.diastolicBP = this.clamp(bp.diastolicBP + perturbation.dbpShift, PHYSIOLOGICAL_CLAMPS.dbpMin, PHYSIOLOGICAL_CLAMPS.dbpMax);
    bp.pulsePressure = bp.systolicBP - bp.diastolicBP;
    bp.mapPressure = bp.diastolicBP + bp.pulsePressure / 3;
    bp.vascularStiffnessIndex *= perturbation.stiffnessScale;
    
    // Pulse pressure widening (anemia, heart failure)
    if (perturbation.pulsePressureWidening !== 0) {
      bp.systolicBP += Math.round(perturbation.pulsePressureWidening / 2);
      bp.diastolicBP -= Math.round(perturbation.pulsePressureWidening / 2);
      bp.pulsePressure = bp.systolicBP - bp.diastolicBP;
    }
  }

  /**
   * Apply circadian perturbations
   */
  applyToCircadian(circadian: CircadianTimeSeries, perturbation: CircadianPerturbationResult, rng: SeededRandom): void {
    // Scale circadian amplitude
    circadian.circadianAmplitude *= perturbation.amplitudeScale;
    
    // Non-dipper status
    if (perturbation.isNonDipper) {
      circadian.isNocturnalNonDipper = true;
      circadian.nocturnalHRDip = false;
    }

    // Disruption: inject noise into HR and BP time series
    if (perturbation.disruptionLevel > 0) {
      for (let i = 0; i < circadian.hrValues.length; i++) {
        circadian.hrValues[i] += rng.gaussian(0, 3 * perturbation.disruptionLevel);
        circadian.sbpValues[i] += rng.gaussian(0, 5 * perturbation.disruptionLevel);
        circadian.dbpValues[i] += rng.gaussian(0, 3 * perturbation.disruptionLevel);
      }
    }
  }

  // ═══════════════════════════════════════════════════════════════
  // Private: per-domain perturbation computation
  // ═══════════════════════════════════════════════════════════════

  private computeECGPerturbation(profiles: readonly DiseaseNoiseProfile[], rng: SeededRandom): ECGPerturbationResult {
    let hrShift = 0;
    let rrIrregularity = 0;
    let sdnnScale = 1;
    let rmssdScale = 1;
    let qrsWidening = 0;
    let qtProlongation = 0;
    let pWaveAbsent = false;
    let rhythmOverride: 'brady' | 'tachy' | 'afib' | null = null;

    for (const p of profiles) {
      hrShift += rng.range(p.ecg.hrShiftMin, p.ecg.hrShiftMax);
      rrIrregularity = Math.max(rrIrregularity, p.ecg.rrIrregularity);
      sdnnScale *= p.hrv.sdnnScale;
      rmssdScale *= p.hrv.rmssdScale;

      if (p.condition === 'heart_failure') qrsWidening += 0.1;
      if (p.condition === 'ckd') qtProlongation += 0.08;
      if (p.condition === 'atrial_fibrillation') { pWaveAbsent = true; rhythmOverride = 'afib'; }
      if (p.condition === 'bradycardia' && !rhythmOverride) rhythmOverride = 'brady';
      if (p.condition === 'tachycardia' && !rhythmOverride) rhythmOverride = 'tachy';
    }

    // Comorbidity compounding clamp
    hrShift = this.clamp(hrShift, -35, 100);

    return { hrShift, rrIrregularity, sdnnScale, rmssdScale, qrsWidening, qtProlongation, pWaveAbsent, rhythmOverride };
  }

  private computeRPPGPerturbation(profiles: readonly DiseaseNoiseProfile[], rng: SeededRandom): RPPGPerturbationResult {
    // For SpO2, take the worst (lowest) baseline
    let spo2Baseline = 99;
    let amplitudeScale = 1;
    let sqiPenalty = 0;
    let sweatNoiseScale = 0;

    for (const p of profiles) {
      const condSpo2 = rng.range(p.rppg.spo2Min, p.rppg.spo2Max);
      spo2Baseline = Math.min(spo2Baseline, condSpo2);
      amplitudeScale *= p.rppg.amplitudeScale;
      sqiPenalty += p.rppg.sqiPenalty;
      if (p.condition === 'hypoglycemia') sweatNoiseScale += 1.5;
    }

    // Clamps
    spo2Baseline = this.clamp(spo2Baseline, PHYSIOLOGICAL_CLAMPS.spo2Min, PHYSIOLOGICAL_CLAMPS.spo2Max);
    amplitudeScale = Math.max(0.2, amplitudeScale);
    sqiPenalty = Math.min(0.4, sqiPenalty);

    return { spo2Baseline, amplitudeScale, sqiPenalty, sweatNoiseScale };
  }

  private computeBPPerturbation(profiles: readonly DiseaseNoiseProfile[], rng: SeededRandom): BPPerturbationResult {
    let sbpShift = 0;
    let dbpShift = 0;
    let stiffnessScale = 1;
    let pulsePressureWidening = 0;

    for (const p of profiles) {
      sbpShift += rng.range(p.bp.sbpShiftMin, p.bp.sbpShiftMax);
      dbpShift += rng.range(p.bp.dbpShiftMin, p.bp.dbpShiftMax);
      stiffnessScale *= p.bp.stiffnessScale;
      
      if (p.condition === 'anemia') pulsePressureWidening += rng.range(5, 15);
      if (p.condition === 'heart_failure') pulsePressureWidening -= rng.range(5, 10);
    }

    // Compounding clamp
    sbpShift = this.clamp(sbpShift, -40, 80);
    dbpShift = this.clamp(dbpShift, -20, 40);
    stiffnessScale = Math.max(0.5, Math.min(2.5, stiffnessScale));

    return { sbpShift, dbpShift, stiffnessScale, pulsePressureWidening };
  }

  private computeCircadianPerturbation(profiles: readonly DiseaseNoiseProfile[], rng: SeededRandom): CircadianPerturbationResult {
    let amplitudeScale = 1;
    let worstDipperProb = 1;
    let disruptionLevel = 0;
    let nocturnalEpisodes = false;

    for (const p of profiles) {
      amplitudeScale *= p.circadian.amplitudeScale;
      worstDipperProb = Math.min(worstDipperProb, p.circadian.dipperProbability);
      disruptionLevel = Math.max(disruptionLevel, p.circadian.disruptionLevel);
      if (p.condition === 'hypoglycemia') nocturnalEpisodes = true;
    }

    const isNonDipper = !rng.bool(worstDipperProb);
    amplitudeScale = Math.max(0.2, amplitudeScale);
    disruptionLevel = Math.min(1.0, disruptionLevel);

    return { amplitudeScale, isNonDipper, disruptionLevel, nocturnalEpisodes };
  }

  private computeRespiratoryPerturbation(profiles: readonly DiseaseNoiseProfile[], rng: SeededRandom): RespiratoryPerturbationResult {
    let rrShift = 0;
    let irregularity = 0;
    let cheyneStokesProbability = 0;

    for (const p of profiles) {
      rrShift += rng.range(p.respiratory.rrShiftMin, p.respiratory.rrShiftMax);
      irregularity = Math.max(irregularity, p.respiratory.irregularity);
      if (p.condition === 'heart_failure') cheyneStokesProbability += 0.15;
    }

    rrShift = this.clamp(rrShift, 0, 20);

    return { rrShift, irregularity, cheyneStokesProbability };
  }

  private computeNeuroPerturbation(profiles: readonly DiseaseNoiseProfile[], _rng: SeededRandom): NeuroPerturbationResult {
    let stressScale = 1;
    let tremorScale = 0;

    for (const p of profiles) {
      stressScale *= p.neuro.stressScale;
      tremorScale = Math.max(tremorScale, p.neuro.tremorScale);
    }

    stressScale = Math.min(3.0, stressScale);
    tremorScale = Math.min(1.0, tremorScale);

    return { stressScale, tremorScale };
  }

  private computePhysioTracePerturbation(profiles: readonly DiseaseNoiseProfile[]): PhysioTracePerturbationResult {
    // Priority: erratic > acute_dip > declining > slow_drift > stable_low > stable
    const priorities: Record<string, number> = {
      erratic: 6, acute_dip: 5, declining: 4, slow_drift: 3, stable_low: 2, stable: 1,
    };
    
    let bestBias: DiseaseNoiseProfile['physiotrace']['trajectoryBias'] = 'stable';
    let bestPriority = 0;

    for (const p of profiles) {
      const pri = priorities[p.physiotrace.trajectoryBias] || 0;
      if (pri > bestPriority) {
        bestPriority = pri;
        bestBias = p.physiotrace.trajectoryBias;
      }
    }

    return { trajectoryBias: bestBias };
  }

  // ═══════════════════════════════════════════════════════════════
  // Utilities
  // ═══════════════════════════════════════════════════════════════

  private neutralResult(): CompletePerturbationResult {
    return {
      ecg: { hrShift: 0, rrIrregularity: 0, sdnnScale: 1, rmssdScale: 1, qrsWidening: 0, qtProlongation: 0, pWaveAbsent: false, rhythmOverride: null },
      rppg: { spo2Baseline: 99, amplitudeScale: 1, sqiPenalty: 0, sweatNoiseScale: 0 },
      bp: { sbpShift: 0, dbpShift: 0, stiffnessScale: 1, pulsePressureWidening: 0 },
      circadian: { amplitudeScale: 1, isNonDipper: false, disruptionLevel: 0, nocturnalEpisodes: false },
      respiratory: { rrShift: 0, irregularity: 0, cheyneStokesProbability: 0 },
      neuro: { stressScale: 1, tremorScale: 0 },
      physiotrace: { trajectoryBias: 'stable' },
      conditionsApplied: [],
      comorbidityCount: 0,
    };
  }

  private clamp(value: number, min: number, max: number): number {
    return Math.max(min, Math.min(max, value));
  }

  private avgRR(intervals: number[]): number {
    if (intervals.length === 0) return 857; // ~70 bpm
    return intervals.reduce((a, b) => a + b, 0) / intervals.length;
  }
}

export const diseaseSpecificPerturbationService = new DiseaseSpecificPerturbationService();
