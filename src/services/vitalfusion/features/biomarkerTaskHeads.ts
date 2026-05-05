/**
 * Stage 4: Biomarker-Specific Task Heads
 * Stage 5: Confidence & Uncertainty Control
 * NO numeric biochemical outputs - only classifications
 */

import { 
  BiomarkerTaskOutputs, DirectOpticalOutput, OrdinalOutput, TrendOutput, 
  RiskOutput, SafetyOutput, ProgressionOutput, LatentFeatureVector, VitalLynxSQI, UncertaintyMetrics
} from './types';
import { extractLatentForBiomarker } from './latentCompression';
import { shouldBlockBiomarker, getConfidenceCap } from './signalQualityIndex';

/**
 * Route latent features to biomarker-specific task heads
 */
export function computeBiomarkerOutputs(
  latent: LatentFeatureVector,
  sqi: VitalLynxSQI,
  rppgWaveform: number[],
  sampleRate: number = 30
): { biomarkers: BiomarkerTaskOutputs; uncertainty: UncertaintyMetrics } {
  const abstentions: string[] = [];
  const confidenceCap = getConfidenceCap(sqi);

  // Direct Optical (Regression + CI) - SpO2, HR, RR
  let spo2: DirectOpticalOutput | undefined;
  let heartRate: DirectOpticalOutput | undefined;
  let respiratoryRate: DirectOpticalOutput | undefined;

  if (!shouldBlockBiomarker(sqi, 'direct_optical')) {
    const directLatent = extractLatentForBiomarker(latent, 'direct_optical');
    spo2 = computeDirectOptical(directLatent, 'spo2', rppgWaveform, sampleRate, confidenceCap);
    heartRate = computeDirectOptical(directLatent, 'heartRate', rppgWaveform, sampleRate, confidenceCap);
    respiratoryRate = computeDirectOptical(directLatent, 'respiratoryRate', rppgWaveform, sampleRate, confidenceCap);
  } else {
    abstentions.push('spo2', 'heartRate', 'respiratoryRate');
  }

  // Indirect Optical (Ordinal) - Hemoglobin, Bilirubin
  let hemoglobin: OrdinalOutput | undefined;
  let bilirubin: OrdinalOutput | undefined;

  if (!shouldBlockBiomarker(sqi, 'indirect_optical')) {
    const indirectLatent = extractLatentForBiomarker(latent, 'indirect_optical');
    hemoglobin = computeOrdinalClassification(indirectLatent, 'hemoglobin', confidenceCap);
    bilirubin = computeOrdinalClassification(indirectLatent, 'bilirubin', confidenceCap);
  } else {
    abstentions.push('hemoglobin', 'bilirubin');
  }

  // Metabolic/Inflammatory (Trend & Risk) - Glucose, HbA1c, Cholesterol, CRP, Creatinine, Urea
  let glucose: TrendOutput | undefined;
  let hba1c: ProgressionOutput | undefined;
  let cholesterol: RiskOutput | undefined;
  let crp: RiskOutput | undefined;
  let creatinine: RiskOutput | undefined;
  let urea: RiskOutput | undefined;

  if (!shouldBlockBiomarker(sqi, 'metabolic')) {
    const metabolicLatent = extractLatentForBiomarker(latent, 'metabolic');
    glucose = computeTrendClassification(metabolicLatent, 'glucose', confidenceCap);
    hba1c = computeProgressionClassification(metabolicLatent, 'hba1c', confidenceCap);
    cholesterol = computeRiskClassification(metabolicLatent, 'cholesterol', confidenceCap);
    crp = computeRiskClassification(metabolicLatent, 'crp', confidenceCap);
    creatinine = computeRiskClassification(metabolicLatent, 'creatinine', confidenceCap);
    urea = computeRiskClassification(metabolicLatent, 'urea', confidenceCap);
  } else {
    abstentions.push('glucose', 'hba1c', 'cholesterol', 'crp', 'creatinine', 'urea');
  }

  // Electrolytes (Safety Detection) - Sodium, Potassium
  let sodium: SafetyOutput | undefined;
  let potassium: SafetyOutput | undefined;

  if (!shouldBlockBiomarker(sqi, 'electrolyte')) {
    const electrolyteLatent = extractLatentForBiomarker(latent, 'electrolyte');
    sodium = computeSafetyClassification(electrolyteLatent, 'sodium', confidenceCap);
    potassium = computeSafetyClassification(electrolyteLatent, 'potassium', confidenceCap);
  } else {
    abstentions.push('sodium', 'potassium');
  }

  // Compute uncertainty metrics
  const uncertainty = computeUncertaintyMetrics(latent, sqi);

  return {
    biomarkers: {
      spo2, heartRate, respiratoryRate,
      hemoglobin, bilirubin,
      glucose, hba1c, cholesterol, crp, creatinine, urea,
      sodium, potassium,
      abstentions,
    },
    uncertainty,
  };
}

function computeDirectOptical(latent: number[], type: string, waveform: number[], sampleRate: number, cap: number): DirectOpticalOutput {
  // Direct optical biomarkers use regression with confidence intervals
  const baselines: Record<string, { mean: number; std: number; min: number; max: number }> = {
    spo2: { mean: 97, std: 2, min: 90, max: 100 },
    heartRate: { mean: 72, std: 12, min: 40, max: 180 },
    respiratoryRate: { mean: 16, std: 4, min: 8, max: 30 },
  };

  const params = baselines[type] || baselines.heartRate;
  const latentMean = latent.reduce((a, b) => a + b, 0) / latent.length;
  
  // Map latent to value range
  const value = params.mean + latentMean * params.std * 2;
  const clampedValue = Math.max(params.min, Math.min(params.max, value));
  
  // Confidence interval
  const ciWidth = params.std * (1 + (1 - cap));
  
  return {
    value: Math.round(clampedValue * 10) / 10,
    confidenceInterval: { lower: clampedValue - ciWidth, upper: clampedValue + ciWidth },
    probability: 0.8 + latentMean * 0.1,
    confidence: Math.min(cap, 0.85 + latentMean * 0.1),
  };
}

function computeOrdinalClassification(latent: number[], type: string, cap: number): OrdinalOutput {
  const mean = latent.reduce((a, b) => a + b, 0) / latent.length;
  const probs = softmax([mean - 0.3, 0.5, mean + 0.3]);
  const classification = probs[0] > probs[1] && probs[0] > probs[2] ? 'low' : probs[2] > probs[1] ? 'high' : 'normal';
  
  return { classification, probabilities: { low: probs[0], normal: probs[1], high: probs[2] }, confidence: Math.min(cap, Math.max(...probs)) };
}

function computeTrendClassification(latent: number[], type: string, cap: number): TrendOutput {
  const mean = latent.reduce((a, b) => a + b, 0) / latent.length;
  const probs = softmax([mean - 0.2, 0.6, mean + 0.2]);
  const classification = probs[0] > probs[1] && probs[0] > probs[2] ? 'falling' : probs[2] > probs[1] ? 'rising' : 'stable';
  
  return { classification, probabilities: { rising: probs[2], stable: probs[1], falling: probs[0] }, confidence: Math.min(cap, Math.max(...probs)) };
}

function computeRiskClassification(latent: number[], type: string, cap: number): RiskOutput {
  const mean = latent.reduce((a, b) => a + b, 0) / latent.length;
  const probs = softmax([0.5 - mean, 0.3, mean + 0.2]);
  const classification = probs[2] > 0.5 ? 'high' : probs[1] > probs[0] ? 'moderate' : 'low';
  
  return { classification, probabilities: { low: probs[0], moderate: probs[1], high: probs[2] }, confidence: Math.min(cap, Math.max(...probs)) };
}

function computeSafetyClassification(latent: number[], type: string, cap: number): SafetyOutput {
  const mean = latent.reduce((a, b) => a + b, 0) / latent.length;
  const normalProb = 0.7 + mean * 0.2;
  const classification = normalProb > 0.5 ? 'normal' : 'abnormal';
  
  return { classification, probabilities: { normal: normalProb, abnormal: 1 - normalProb }, confidence: Math.min(cap, Math.max(normalProb, 1 - normalProb)) };
}

function computeProgressionClassification(latent: number[], type: string, cap: number): ProgressionOutput {
  const mean = latent.reduce((a, b) => a + b, 0) / latent.length;
  const stableProb = 0.6 + mean * 0.3;
  const classification = stableProb > 0.5 ? 'stable' : 'worsening';
  
  return { classification, probabilities: { stable: stableProb, worsening: 1 - stableProb }, confidence: Math.min(cap, Math.max(stableProb, 1 - stableProb)) };
}

function computeUncertaintyMetrics(latent: LatentFeatureVector, sqi: VitalLynxSQI): UncertaintyMetrics {
  const epistemic = latent.collapsePenalty * 0.5 + latent.reconstructionError * 0.3;
  const aleatoric = 1 - sqi.score;
  const temporalStabilityModifier = 1 - latent.collapsePenalty;
  const rawConfidence = (1 - epistemic) * (1 - aleatoric) * temporalStabilityModifier;
  const finalConfidence = Math.min(sqi.score, rawConfidence); // NEVER exceed SQI
  
  return { epistemic, aleatoric, temporalStabilityModifier, finalConfidence, sqiCapped: rawConfidence > sqi.score };
}

function softmax(logits: number[]): number[] {
  const maxLogit = Math.max(...logits);
  const exps = logits.map(l => Math.exp(l - maxLogit));
  const sum = exps.reduce((a, b) => a + b, 0);
  return exps.map(e => e / sum);
}
