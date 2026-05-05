/**
 * Domain Adaptation & Fairness Layer
 * Ensures model generalization across population groups
 */

import { BiomarkerKey } from '@/utils/calibration/calibrationConfig';

export type FitzpatrickType = 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';
export type EthnicityCluster = 'caucasian' | 'african' | 'asian' | 'hispanic' | 'middle-eastern' | 'other';

export interface PopulationFeatures {
  fitzpatrickType: FitzpatrickType;
  fitzpatrickNormalized: number; // 0-1 scale
  bmi: number;
  bmiNormalized: number; // 0-1 scale
  ethnicity: EthnicityCluster;
  age: number;
  sex: 'male' | 'female' | 'other';
}

export interface DomainAdaptationWeights {
  fitzpatrickWeight: number;
  bmiWeight: number;
  ethnicityEmbedding: number[];
  interactionFeatures: {
    rppg_amplitude_fitz: number;
    hb_bmi: number;
    lighting_crp: number;
  };
}

export interface FairnessMetrics {
  groupName: string;
  mae: number;
  rmse: number;
  r2: number;
  sampleCount: number;
}

export interface BiasAuditReport {
  biomarker: BiomarkerKey;
  overallR2: number;
  groupMetrics: FairnessMetrics[];
  deltaR2: number; // max R² difference between groups
  deltaMae: number; // max MAE difference (as percentage)
  fairnessScore: number; // 0-1, higher is better
  passed: boolean; // true if ΔR² < 0.1 and ΔMAE < 10%
}

/**
 * Normalize Fitzpatrick type to continuous 0-1 scale
 */
export function normalizeFitzpatrick(type: FitzpatrickType): number {
  const mapping: Record<FitzpatrickType, number> = {
    'I': 0.0,
    'II': 0.2,
    'III': 0.4,
    'IV': 0.6,
    'V': 0.8,
    'VI': 1.0
  };
  return mapping[type];
}

/**
 * Normalize BMI to 0-1 scale (15-50 kg/m² range)
 */
export function normalizeBMI(bmi: number): number {
  const MIN_BMI = 15;
  const MAX_BMI = 50;
  return Math.max(0, Math.min(1, (bmi - MIN_BMI) / (MAX_BMI - MIN_BMI)));
}

/**
 * Generate ethnicity embedding (simple one-hot for now)
 */
export function generateEthnicityEmbedding(ethnicity: EthnicityCluster): number[] {
  const clusters: EthnicityCluster[] = [
    'caucasian', 'african', 'asian', 'hispanic', 'middle-eastern', 'other'
  ];
  return clusters.map(c => c === ethnicity ? 1 : 0);
}

/**
 * Calculate interaction features for enhanced model input
 */
export function calculateInteractionFeatures(
  rppgAmplitude: number,
  fitzpatrickNorm: number,
  hbPrediction: number,
  bmiNorm: number,
  lightingTemp: number,
  crpNoise: number
): DomainAdaptationWeights['interactionFeatures'] {
  return {
    // rPPG amplitude inversely related to skin pigmentation
    rppg_amplitude_fitz: rppgAmplitude * (1 / (fitzpatrickNorm + 0.1)),
    
    // Hemoglobin prediction adjusted by BMI
    hb_bmi: hbPrediction * bmiNorm,
    
    // Lighting temperature effect on CRP noise
    lighting_crp: (lightingTemp / 5500) * crpNoise
  };
}

/**
 * Compute domain adaptation weights from population features
 */
export function computeDomainWeights(
  features: PopulationFeatures,
  rppgAmplitude: number,
  hbPrediction: number,
  lightingTemp: number,
  crpNoise: number
): DomainAdaptationWeights {
  const fitzNorm = normalizeFitzpatrick(features.fitzpatrickType);
  const bmiNorm = normalizeBMI(features.bmi);
  
  return {
    fitzpatrickWeight: 1.0 - (fitzNorm * 0.3), // Higher weight for darker skin
    bmiWeight: 1.0 + (Math.abs(bmiNorm - 0.5) * 0.2), // Higher weight for extreme BMI
    ethnicityEmbedding: generateEthnicityEmbedding(features.ethnicity),
    interactionFeatures: calculateInteractionFeatures(
      rppgAmplitude,
      fitzNorm,
      hbPrediction,
      bmiNorm,
      lightingTemp,
      crpNoise
    )
  };
}

/**
 * Perform bias audit across population groups
 */
export function performBiasAudit(
  biomarker: BiomarkerKey,
  predictions: number[],
  groundTruth: number[],
  groups: string[]
): BiasAuditReport {
  // Group predictions by demographic group
  const groupedData = new Map<string, { pred: number[], truth: number[] }>();
  
  groups.forEach((group, i) => {
    if (!groupedData.has(group)) {
      groupedData.set(group, { pred: [], truth: [] });
    }
    groupedData.get(group)!.pred.push(predictions[i]);
    groupedData.get(group)!.truth.push(groundTruth[i]);
  });
  
  // Calculate metrics per group
  const groupMetrics: FairnessMetrics[] = [];
  let overallR2 = 0;
  
  groupedData.forEach((data, groupName) => {
    const { pred, truth } = data;
    const n = pred.length;
    
    // MAE
    const mae = pred.reduce((sum, p, i) => sum + Math.abs(p - truth[i]), 0) / n;
    
    // RMSE
    const rmse = Math.sqrt(
      pred.reduce((sum, p, i) => sum + Math.pow(p - truth[i], 2), 0) / n
    );
    
    // R²
    const truthMean = truth.reduce((a, b) => a + b, 0) / n;
    const ssRes = pred.reduce((sum, p, i) => sum + Math.pow(truth[i] - p, 2), 0);
    const ssTot = truth.reduce((sum, t) => sum + Math.pow(t - truthMean, 2), 0);
    const r2 = 1 - (ssRes / ssTot);
    
    groupMetrics.push({ groupName, mae, rmse, r2, sampleCount: n });
  });
  
  // Calculate overall R² (weighted by sample size)
  const totalSamples = groupMetrics.reduce((sum, g) => sum + g.sampleCount, 0);
  overallR2 = groupMetrics.reduce(
    (sum, g) => sum + (g.r2 * g.sampleCount / totalSamples), 
    0
  );
  
  // Calculate fairness metrics
  const r2Values = groupMetrics.map(g => g.r2);
  const maeValues = groupMetrics.map(g => g.mae);
  
  const deltaR2 = Math.max(...r2Values) - Math.min(...r2Values);
  const meanMae = maeValues.reduce((a, b) => a + b, 0) / maeValues.length;
  const deltaMae = ((Math.max(...maeValues) - Math.min(...maeValues)) / meanMae) * 100;
  
  // Fairness score (0-1, higher is better)
  const r2Fairness = Math.max(0, 1 - deltaR2 / 0.2); // penalize if ΔR² > 0.2
  const maeFairness = Math.max(0, 1 - deltaMae / 20); // penalize if ΔMAE > 20%
  const fairnessScore = (r2Fairness + maeFairness) / 2;
  
  // Pass if ΔR² < 0.1 and ΔMAE < 10%
  const passed = deltaR2 < 0.1 && deltaMae < 10;
  
  return {
    biomarker,
    overallR2,
    groupMetrics,
    deltaR2,
    deltaMae,
    fairnessScore,
    passed
  };
}

/**
 * Apply loss weighting to balance minority group representations
 */
export function calculateSampleWeight(
  fitzpatrickType: FitzpatrickType,
  ethnicity: EthnicityCluster,
  datasetDistribution: Map<string, number>
): number {
  const groupKey = `${fitzpatrickType}_${ethnicity}`;
  const groupSize = datasetDistribution.get(groupKey) || 1;
  const totalSamples = Array.from(datasetDistribution.values())
    .reduce((a, b) => a + b, 0);
  
  // Inverse frequency weighting
  const expectedSize = totalSamples / datasetDistribution.size;
  return Math.sqrt(expectedSize / groupSize); // sqrt to avoid over-weighting
}
