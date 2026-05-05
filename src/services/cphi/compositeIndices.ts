/**
 * CPHI Composite Health Indices
 * Computes VSI, MBI, NRC from physiological signals
 * 
 * DB-DRIVEN: Reference ranges and weights loaded from acuvital_coefficient_defaults (domain='cphi')
 */

import { PhysiologicalVitals } from '@/types/physiologicalVitals';
import { coefficientLoaderService } from '@/services/acuvital/CoefficientLoaderService';

/** @deprecated Use PhysiologicalVitals directly. Kept for backward compatibility. */
export type CompositeIndicesInput = PhysiologicalVitals;

export interface VSIResult {
  score: number;
  hrvNorm: number;
  hrDeviationNorm: number;
  rrVariabilityNorm: number;
  interpretation: 'stable' | 'mild_instability' | 'unstable';
}

export interface MBIResult {
  score: number;
  perfusionStability: number;
  hrvNorm: number;
  pulseAmplitudeConsistency: number;
  interpretation: 'balanced' | 'mild_stress' | 'metabolic_stress';
}

export interface NRCResult {
  score: number;
  coherenceRatio: number;
  respirationCoupling: number;
  interpretation: 'balanced' | 'mild_imbalance' | 'autonomic_stress';
}

/** Get reference ranges from DB-loaded CPHI config */
function getRefRanges() {
  const cphi = coefficientLoaderService.getCPHIWeights();
  const ref = cphi.reference_ranges;
  return {
    hr: ref?.hr || { mean: 72, std: 12 },
    hrvSDNN: ref?.hrvSDNN || { min: 20, max: 120 },
    rr: ref?.rr || { mean: 16, std: 4 },
    pulseAmp: ref?.pulseAmp || { min: 0.5, max: 5.0 },
    perfusion: ref?.perfusion || { min: 0.1, max: 2.0 },
  };
}

/** Get VSI weights from DB */
function getVSIWeights() {
  const cphi = coefficientLoaderService.getCPHIWeights();
  return cphi.vsi_weights || { hrv: 0.4, hr_deviation: 0.3, rr_variability: 0.3 };
}

/** Get MBI weights from DB */
function getMBIWeights() {
  const cphi = coefficientLoaderService.getCPHIWeights();
  return cphi.mbi_weights || { perfusion: 0.5, hrv: 0.3, pulse_amplitude: 0.2 };
}

/** Get NRC weights from DB */
function getNRCWeights() {
  const cphi = coefficientLoaderService.getCPHIWeights();
  return cphi.nrc_weights || { coherence: 0.6, respiration_coupling: 0.4 };
}

/** Normalize value to 0–1 range */
function normalize(value: number, min: number, max: number): number {
  return Math.max(0, Math.min(1, (value - min) / (max - min)));
}

/**
 * Vital Stability Index (VSI)
 * VSI = w.hrv × HRV_norm + w.hr_deviation × (1 − HR_deviation_norm) + w.rr_variability × (1 − RR_variability_norm)
 */
export function computeVSI(input: PhysiologicalVitals): VSIResult {
  const REF = getRefRanges();
  const w = getVSIWeights();

  const hrvNorm = normalize(input.hrvSDNN, REF.hrvSDNN.min, REF.hrvSDNN.max);
  const hrDeviation = Math.abs(input.heartRate - REF.hr.mean) / REF.hr.mean;
  const hrDeviationNorm = Math.min(1, hrDeviation);
  const rrDeviation = Math.abs(input.respirationRate - REF.rr.mean) / REF.rr.mean;
  const rrVariabilityNorm = Math.min(1, rrDeviation);

  const score = w.hrv * hrvNorm + w.hr_deviation * (1 - hrDeviationNorm) + w.rr_variability * (1 - rrVariabilityNorm);

  return {
    score: Math.max(0, Math.min(1, score)),
    hrvNorm,
    hrDeviationNorm,
    rrVariabilityNorm,
    interpretation: score >= 0.7 ? 'stable' : score >= 0.4 ? 'mild_instability' : 'unstable',
  };
}

/**
 * Metabolic Balance Index (MBI)
 * MBI = w.perfusion × perfusion_stability + w.hrv × HRV_norm + w.pulse_amplitude × pulse_amplitude_consistency
 */
export function computeMBI(input: PhysiologicalVitals): MBIResult {
  const REF = getRefRanges();
  const w = getMBIWeights();

  const perfusionStability = normalize(
    input.perfusionIndex ?? 1.0,
    REF.perfusion.min,
    REF.perfusion.max
  );
  const hrvNorm = normalize(input.hrvSDNN, REF.hrvSDNN.min, REF.hrvSDNN.max);
  const pulseAmplitudeConsistency = normalize(
    input.pulseAmplitude,
    REF.pulseAmp.min,
    REF.pulseAmp.max
  );

  const score = w.perfusion * perfusionStability + w.hrv * hrvNorm + w.pulse_amplitude * pulseAmplitudeConsistency;

  return {
    score: Math.max(0, Math.min(1, score)),
    perfusionStability,
    hrvNorm,
    pulseAmplitudeConsistency,
    interpretation: score >= 0.7 ? 'balanced' : score >= 0.4 ? 'mild_stress' : 'metabolic_stress',
  };
}

/**
 * Neuro-Regulatory Coherence (NRC)
 * coherence_ratio = HF / (LF + HF)
 * NRC = w.coherence × coherence_ratio + w.respiration_coupling × respiration_coupling_score
 */
export function computeNRC(input: PhysiologicalVitals): NRCResult {
  const w = getNRCWeights();

  const lf = input.lfPower ?? estimateLFPower(input.hrvSDNN, input.hrvRMSSD);
  const hf = input.hfPower ?? estimateHFPower(input.hrvRMSSD);
  const total = lf + hf;
  const coherenceRatio = total > 0 ? hf / total : 0.5;
  const respirationCoupling = input.respirationCouplingScore ?? estimateRespirationCoupling(input);

  const score = w.coherence * coherenceRatio + w.respiration_coupling * respirationCoupling;

  return {
    score: Math.max(0, Math.min(1, score)),
    coherenceRatio,
    respirationCoupling,
    interpretation: score >= 0.6 ? 'balanced' : score >= 0.35 ? 'mild_imbalance' : 'autonomic_stress',
  };
}

function estimateLFPower(sdnn: number, rmssd: number): number {
  return Math.max(0, (sdnn * sdnn - rmssd * rmssd) * 0.001);
}

function estimateHFPower(rmssd: number): number {
  return rmssd * rmssd * 0.001;
}

function estimateRespirationCoupling(input: PhysiologicalVitals): number {
  const REF = getRefRanges();
  const hrvFactor = normalize(input.hrvRMSSD, 15, 80);
  const rrFactor = 1 - Math.min(1, Math.abs(input.respirationRate - REF.rr.mean) / 10);
  return 0.6 * hrvFactor + 0.4 * rrFactor;
}
