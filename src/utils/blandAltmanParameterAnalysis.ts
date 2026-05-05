/**
 * Bland-Altman Parameter Agreement Analysis
 * Extended calculations for all 37 SpectraSense parameters
 */

import { BlandAltmanParameterData, SubgroupLoAData, BlandAltmanParameterConfig } from '@/types/syntheticImpactAnalyzer';

// Complete parameter inventory - 37 parameters across 7 categories
export const BLAND_ALTMAN_PARAMETERS: BlandAltmanParameterConfig[] = [
  // === VITALS (7) ===
  { key: 'hr', name: 'Heart Rate', category: 'vitals', unit: 'BPM', clinicalThreshold: 5, baselineValue: 72 },
  { key: 'rr', name: 'Respiratory Rate', category: 'vitals', unit: 'breaths/min', clinicalThreshold: 2, baselineValue: 16 },
  { key: 'sbp', name: 'Systolic BP', category: 'vitals', unit: 'mmHg', clinicalThreshold: 10, baselineValue: 120 },
  { key: 'dbp', name: 'Diastolic BP', category: 'vitals', unit: 'mmHg', clinicalThreshold: 8, baselineValue: 80 },
  { key: 'spo2', name: 'Oxygen Saturation', category: 'vitals', unit: '%', clinicalThreshold: 2, baselineValue: 97 },
  { key: 'temp', name: 'Temperature', category: 'vitals', unit: '°C', clinicalThreshold: 0.3, baselineValue: 36.8 },
  { key: 'hrv', name: 'Heart Rate Variability', category: 'vitals', unit: 'ms', clinicalThreshold: 10, baselineValue: 45 },

  // === METABOLIC (5) ===
  { key: 'hb', name: 'Hemoglobin', category: 'metabolic', unit: 'g/dL', clinicalThreshold: 0.5, baselineValue: 14.2 },
  { key: 'hba1c', name: 'HbA1c', category: 'metabolic', unit: '%', clinicalThreshold: 0.3, baselineValue: 5.6 },
  { key: 'glucose', name: 'Blood Glucose', category: 'metabolic', unit: 'mg/dL', clinicalThreshold: 15, baselineValue: 100 },
  { key: 'chol', name: 'Total Cholesterol', category: 'metabolic', unit: 'mg/dL', clinicalThreshold: 20, baselineValue: 180 },
  { key: 'bili', name: 'Bilirubin', category: 'metabolic', unit: 'mg/dL', clinicalThreshold: 0.3, baselineValue: 0.8 },

  // === ELECTROLYTES (5) ===
  { key: 'na', name: 'Sodium', category: 'electrolytes', unit: 'mEq/L', clinicalThreshold: 3, baselineValue: 140 },
  { key: 'k', name: 'Potassium', category: 'electrolytes', unit: 'mEq/L', clinicalThreshold: 0.3, baselineValue: 4.2 },
  { key: 'cl', name: 'Chloride', category: 'electrolytes', unit: 'mEq/L', clinicalThreshold: 3, baselineValue: 102 },
  { key: 'ca', name: 'Calcium', category: 'electrolytes', unit: 'mg/dL', clinicalThreshold: 0.5, baselineValue: 9.5 },
  { key: 'mg', name: 'Magnesium', category: 'electrolytes', unit: 'mg/dL', clinicalThreshold: 0.2, baselineValue: 2.0 },

  // === RENAL (3) ===
  { key: 'creat', name: 'Creatinine', category: 'renal', unit: 'mg/dL', clinicalThreshold: 0.2, baselineValue: 1.0 },
  { key: 'bun', name: 'Blood Urea Nitrogen', category: 'renal', unit: 'mg/dL', clinicalThreshold: 3, baselineValue: 15 },
  { key: 'egfr', name: 'eGFR', category: 'renal', unit: 'mL/min', clinicalThreshold: 10, baselineValue: 90 },

  // === CIRCADIAN (6) ===
  { key: 'rai', name: 'Rhythm Alignment Index', category: 'circadian', unit: 'score', clinicalThreshold: 5, baselineValue: 75 },
  { key: 'chronotype', name: 'Chronotype Score', category: 'circadian', unit: 'score', clinicalThreshold: 0.5, baselineValue: 3.5 },
  { key: 'ampm', name: 'AM/PM Pattern Stability', category: 'circadian', unit: 'ratio', clinicalThreshold: 0.1, baselineValue: 0.85 },
  { key: 'nri', name: 'Nighttime Recovery Intelligence', category: 'circadian', unit: 'score', clinicalThreshold: 5, baselineValue: 70 },
  { key: 'noct_dip', name: 'Nocturnal Dip', category: 'circadian', unit: '%', clinicalThreshold: 3, baselineValue: 12 },
  { key: 'phase_shift', name: 'Phase Shift', category: 'circadian', unit: 'hours', clinicalThreshold: 0.5, baselineValue: 0 },

  // === NEURO RISK (6) ===
  { key: 'lsli', name: 'Latent Stress Load Index', category: 'neuro', unit: 'score', clinicalThreshold: 5, baselineValue: 35 },
  { key: 'neuro_idx', name: 'Neurodegenerative Index', category: 'neuro', unit: 'score', clinicalThreshold: 5, baselineValue: 20 },
  { key: 'fall_risk', name: 'Fall Risk Score', category: 'neuro', unit: 'probability', clinicalThreshold: 0.05, baselineValue: 0.15 },
  { key: 'parkinson', name: 'Parkinsonian Cue Score', category: 'neuro', unit: 'score', clinicalThreshold: 3, baselineValue: 8 },
  { key: 'mri', name: 'Micro-Recovery Index', category: 'neuro', unit: 'score', clinicalThreshold: 5, baselineValue: 65 },
  { key: 'cog_load', name: 'Cognitive Load', category: 'neuro', unit: 'score', clinicalThreshold: 5, baselineValue: 45 },

  // === COMPOSITE INDICES (5) ===
  { key: 'cmi', name: 'Cardiometabolic Index', category: 'indices', unit: 'score', clinicalThreshold: 5, baselineValue: 72 },
  { key: 'chi', name: 'Cognitive Health Index', category: 'indices', unit: 'score', clinicalThreshold: 5, baselineValue: 78 },
  { key: 'srs', name: 'Stress Recovery Score', category: 'indices', unit: 'score', clinicalThreshold: 5, baselineValue: 68 },
  { key: 'vasc_age', name: 'Vascular Age', category: 'indices', unit: 'years', clinicalThreshold: 3, baselineValue: 45 },
  { key: 'rhs', name: 'Respiratory Health Score', category: 'indices', unit: 'score', clinicalThreshold: 5, baselineValue: 82 },
];

// Category display configuration
export const CATEGORY_CONFIG: Record<string, { label: string; icon: string; color: string }> = {
  vitals: { label: 'Vitals', icon: 'Activity', color: 'text-red-600' },
  metabolic: { label: 'Metabolic', icon: 'FlaskConical', color: 'text-amber-600' },
  electrolytes: { label: 'Electrolytes', icon: 'Zap', color: 'text-yellow-600' },
  renal: { label: 'Renal', icon: 'Droplets', color: 'text-blue-600' },
  circadian: { label: 'Circadian', icon: 'Moon', color: 'text-purple-600' },
  neuro: { label: 'Neuro Risk', icon: 'Brain', color: 'text-pink-600' },
  indices: { label: 'Indices', icon: 'BarChart3', color: 'text-indigo-600' },
};

/**
 * Calculate Bland-Altman metrics for a single parameter
 */
export function calculateParameterAgreement(
  m0Values: number[],
  m1Values: number[],
  config: BlandAltmanParameterConfig,
  subgroupLabels?: string[]
): BlandAltmanParameterData {
  if (m0Values.length !== m1Values.length || m0Values.length === 0) {
    throw new Error('M0 and M1 arrays must have equal non-zero length');
  }

  const n = m0Values.length;
  const differences = m1Values.map((v, i) => v - m0Values[i]);
  const means = m0Values.map((v, i) => (v + m1Values[i]) / 2);

  // Basic Bland-Altman metrics
  const meanDifference = differences.reduce((a, b) => a + b, 0) / n;
  const variance = differences.reduce((acc, d) => acc + Math.pow(d - meanDifference, 2), 0) / (n - 1);
  const stdDifference = Math.sqrt(variance);
  const upperLoA = meanDifference + 1.96 * stdDifference;
  const lowerLoA = meanDifference - 1.96 * stdDifference;

  // Pearson correlation
  const m0Mean = m0Values.reduce((a, b) => a + b, 0) / n;
  const m1Mean = m1Values.reduce((a, b) => a + b, 0) / n;
  const numerator = m0Values.reduce((acc, v, i) => acc + (v - m0Mean) * (m1Values[i] - m1Mean), 0);
  const m0SS = m0Values.reduce((acc, v) => acc + Math.pow(v - m0Mean, 2), 0);
  const m1SS = m1Values.reduce((acc, v) => acc + Math.pow(v - m1Mean, 2), 0);
  const correlationCoefficient = m0SS > 0 && m1SS > 0 ? numerator / Math.sqrt(m0SS * m1SS) : 1;

  // Heteroscedasticity detection via linear regression (diff ~ mean)
  const { slope: trendSlope, pValue: trendPValue } = linearRegression(means, differences);
  const heteroscedasticityDetected = Math.abs(trendSlope) > 0.05 && trendPValue < 0.05;

  // Subgroup LoA widening
  const subgroupWidening = subgroupLabels 
    ? computeSubgroupWidening(differences, means, subgroupLabels, upperLoA - lowerLoA)
    : [];

  // Plot data
  const plotData = means.map((mean, i) => ({
    mean,
    diff: differences[i],
    subgroup: subgroupLabels?.[i],
  }));

  // Flag determination
  const { flag, flagReason } = determineFlag(
    meanDifference,
    config.clinicalThreshold,
    heteroscedasticityDetected,
    trendSlope,
    subgroupWidening
  );

  return {
    key: config.key,
    name: config.name,
    category: config.category,
    unit: config.unit,
    sampleSize: n,
    meanDifference,
    stdDifference,
    upperLoA,
    lowerLoA,
    correlationCoefficient,
    trendSlope,
    trendPValue,
    heteroscedasticityDetected,
    subgroupWidening,
    plotData,
    flag,
    flagReason,
    clinicalThreshold: config.clinicalThreshold,
  };
}

/**
 * Simple linear regression for heteroscedasticity detection
 */
function linearRegression(x: number[], y: number[]): { slope: number; intercept: number; pValue: number } {
  const n = x.length;
  if (n < 3) return { slope: 0, intercept: 0, pValue: 1 };

  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((acc, xi, i) => acc + xi * y[i], 0);
  const sumX2 = x.reduce((a, b) => a + b * b, 0);
  const sumY2 = y.reduce((a, b) => a + b * b, 0);

  const denom = n * sumX2 - sumX * sumX;
  if (denom === 0) return { slope: 0, intercept: 0, pValue: 1 };

  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;

  // Calculate R² and approximate p-value
  const yMean = sumY / n;
  const ssTotal = sumY2 - n * yMean * yMean;
  const ssResidual = y.reduce((acc, yi, i) => {
    const predicted = slope * x[i] + intercept;
    return acc + Math.pow(yi - predicted, 2);
  }, 0);
  
  const r2 = ssTotal > 0 ? 1 - ssResidual / ssTotal : 0;
  
  // Approximate p-value from F-statistic (simplified)
  const f = ((ssTotal - ssResidual) / 1) / (ssResidual / (n - 2));
  const pValue = f > 0 ? Math.exp(-0.5 * f) : 1; // Simplified approximation

  return { slope, intercept, pValue: Math.min(1, pValue) };
}

/**
 * Compute subgroup-specific LoA widening
 */
function computeSubgroupWidening(
  differences: number[],
  means: number[],
  subgroupLabels: string[],
  overallLoAWidth: number
): SubgroupLoAData[] {
  const subgroups = [...new Set(subgroupLabels)];
  
  return subgroups.map(sg => {
    const indices = subgroupLabels.map((l, i) => l === sg ? i : -1).filter(i => i >= 0);
    const sgDiffs = indices.map(i => differences[i]);
    
    if (sgDiffs.length < 5) {
      return { subgroup: sg, loaWidth: overallLoAWidth, baselineLoaWidth: overallLoAWidth, wideningPercent: 0, flagged: false };
    }

    const sgMean = sgDiffs.reduce((a, b) => a + b, 0) / sgDiffs.length;
    const sgVar = sgDiffs.reduce((acc, d) => acc + Math.pow(d - sgMean, 2), 0) / (sgDiffs.length - 1);
    const sgStd = Math.sqrt(sgVar);
    const sgLoAWidth = 2 * 1.96 * sgStd;

    const wideningPercent = ((sgLoAWidth - overallLoAWidth) / overallLoAWidth) * 100;

    return {
      subgroup: sg,
      loaWidth: sgLoAWidth,
      baselineLoaWidth: overallLoAWidth,
      wideningPercent,
      flagged: wideningPercent > 20,
    };
  });
}

/**
 * Determine PASS/REVIEW/FAIL flag and reason
 */
function determineFlag(
  bias: number,
  threshold: number,
  heteroscedasticity: boolean,
  trendSlope: number,
  subgroupWidening: SubgroupLoAData[]
): { flag: 'pass' | 'review' | 'fail'; flagReason: string } {
  const absBias = Math.abs(bias);
  const hasSubgroupFail = subgroupWidening.some(s => s.wideningPercent > 50);
  const hasSubgroupReview = subgroupWidening.some(s => s.flagged);

  // FAIL conditions
  if (absBias > threshold) {
    return { flag: 'fail', flagReason: `Bias (${bias.toFixed(2)}) exceeds clinical threshold (±${threshold})` };
  }
  if (heteroscedasticity && Math.abs(trendSlope) > 0.1) {
    return { flag: 'fail', flagReason: `Severe heteroscedasticity detected (slope: ${trendSlope.toFixed(3)})` };
  }
  if (hasSubgroupFail) {
    const failedSg = subgroupWidening.find(s => s.wideningPercent > 50);
    return { flag: 'fail', flagReason: `Subgroup ${failedSg?.subgroup} shows >50% LoA widening` };
  }

  // REVIEW conditions
  if (absBias > threshold * 0.7) {
    return { flag: 'review', flagReason: `Bias (${bias.toFixed(2)}) approaching threshold (±${threshold})` };
  }
  if (heteroscedasticity) {
    return { flag: 'review', flagReason: `Heteroscedasticity detected (slope: ${trendSlope.toFixed(3)})` };
  }
  if (hasSubgroupReview) {
    const reviewSg = subgroupWidening.find(s => s.flagged);
    return { flag: 'review', flagReason: `Subgroup ${reviewSg?.subgroup} shows LoA widening (${reviewSg?.wideningPercent.toFixed(1)}%)` };
  }

  // PASS
  return { flag: 'pass', flagReason: 'All checks passed' };
}

/**
 * Generate simulated M0/M1 paired data for a parameter
 */
export function generateSimulatedPairs(
  config: BlandAltmanParameterConfig,
  sampleSize: number = 500,
  seed?: number
): { m0Values: number[]; m1Values: number[]; subgroupLabels: string[] } {
  const seededRandom = seed !== undefined ? seededRandomGenerator(seed) : Math.random;
  const subgroups = ['Fitzpatrick I-II', 'Fitzpatrick III-IV', 'Fitzpatrick V-VI', 'Age 18-35', 'Age 36-55', 'Age 56+'];
  
  const m0Values: number[] = [];
  const m1Values: number[] = [];
  const subgroupLabels: string[] = [];

  // Base variation scales by category
  const variationScale: Record<string, number> = {
    vitals: 0.08,
    metabolic: 0.06,
    electrolytes: 0.03,
    renal: 0.05,
    circadian: 0.10,
    neuro: 0.12,
    indices: 0.08,
  };

  const baseVariation = variationScale[config.category] || 0.08;

  for (let i = 0; i < sampleSize; i++) {
    // Assign subgroup
    const subgroup = subgroups[Math.floor(seededRandom() * subgroups.length)];
    subgroupLabels.push(subgroup);

    // Generate M0 value with natural variation
    const m0 = config.baselineValue * (1 + (seededRandom() - 0.5) * baseVariation * 2);
    m0Values.push(m0);

    // Generate M1 value with small systematic bias and random noise
    // Bias is typically small and within clinical threshold
    const systematicBias = config.clinicalThreshold * 0.3 * (seededRandom() - 0.4); // Slight positive bias tendency
    const noise = config.clinicalThreshold * 0.5 * (seededRandom() - 0.5) * 2;
    
    // Add subgroup-specific variation for realism
    let subgroupEffect = 0;
    if (subgroup.includes('V-VI')) {
      subgroupEffect = config.clinicalThreshold * 0.1 * (seededRandom() - 0.3);
    }

    const m1 = m0 + systematicBias + noise + subgroupEffect;
    m1Values.push(m1);
  }

  return { m0Values, m1Values, subgroupLabels };
}

/**
 * Seeded random number generator for reproducibility
 */
function seededRandomGenerator(seed: number): () => number {
  let s = seed;
  return () => {
    s = Math.sin(s) * 10000;
    return s - Math.floor(s);
  };
}

export default {
  BLAND_ALTMAN_PARAMETERS,
  CATEGORY_CONFIG,
  calculateParameterAgreement,
  generateSimulatedPairs,
};
