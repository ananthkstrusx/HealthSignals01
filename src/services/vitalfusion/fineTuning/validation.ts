/**
 * Forecura Vytalynx Validation Framework (VF-FT-033)
 * RMSE Computation, Confidence Intervals, and Fairness Metrics
 */

import { ValidationMetrics, FairnessMetrics, ParameterType } from './types';

interface ValidationDataPoint {
  predicted: number;
  actual: number;
  fitzpatrickType: string;
  bmi: number;
  ethnicity: string;
}

/**
 * Calculate Relative RMSE
 * RMSE relative to the mean of actual values
 */
export function calculateRelativeRMSE(
  predictions: number[],
  actuals: number[]
): number {
  if (predictions.length !== actuals.length || predictions.length === 0) {
    throw new Error('Invalid data for RMSE calculation');
  }
  
  const n = predictions.length;
  const meanActual = actuals.reduce((sum, val) => sum + val, 0) / n;
  
  // Calculate RMSE
  const squaredErrors = predictions.map((pred, i) => 
    Math.pow(pred - actuals[i], 2)
  );
  const mse = squaredErrors.reduce((sum, val) => sum + val, 0) / n;
  const rmse = Math.sqrt(mse);
  
  // Relative RMSE as percentage
  return (rmse / meanActual) * 100;
}

/**
 * Calculate Mean Absolute Error
 */
export function calculateMAE(
  predictions: number[],
  actuals: number[]
): number {
  if (predictions.length !== actuals.length || predictions.length === 0) {
    throw new Error('Invalid data for MAE calculation');
  }
  
  const absoluteErrors = predictions.map((pred, i) => 
    Math.abs(pred - actuals[i])
  );
  
  return absoluteErrors.reduce((sum, val) => sum + val, 0) / predictions.length;
}

/**
 * Calculate R² (Coefficient of Determination)
 */
export function calculateR2(
  predictions: number[],
  actuals: number[]
): number {
  if (predictions.length !== actuals.length || predictions.length === 0) {
    throw new Error('Invalid data for R² calculation');
  }
  
  const n = predictions.length;
  const meanActual = actuals.reduce((sum, val) => sum + val, 0) / n;
  
  // Total Sum of Squares
  const ssTot = actuals.reduce((sum, val) => 
    sum + Math.pow(val - meanActual, 2), 0
  );
  
  // Residual Sum of Squares
  const ssRes = predictions.reduce((sum, pred, i) => 
    sum + Math.pow(actuals[i] - pred, 2), 0
  );
  
  return 1 - (ssRes / ssTot);
}

/**
 * Calculate 95% Confidence Interval using Bootstrap
 */
export function calculate95CI(
  predictions: number[],
  actuals: number[],
  bootstrapSamples: number = 1000
): [number, number] {
  const n = predictions.length;
  const rmseValues: number[] = [];
  
  // Bootstrap resampling
  for (let i = 0; i < bootstrapSamples; i++) {
    const sampledPredictions: number[] = [];
    const sampledActuals: number[] = [];
    
    for (let j = 0; j < n; j++) {
      const idx = Math.floor(Math.random() * n);
      sampledPredictions.push(predictions[idx]);
      sampledActuals.push(actuals[idx]);
    }
    
    rmseValues.push(calculateRelativeRMSE(sampledPredictions, sampledActuals));
  }
  
  // Sort and get 2.5th and 97.5th percentiles
  rmseValues.sort((a, b) => a - b);
  const lowerIdx = Math.floor(bootstrapSamples * 0.025);
  const upperIdx = Math.floor(bootstrapSamples * 0.975);
  
  return [rmseValues[lowerIdx], rmseValues[upperIdx]];
}

/**
 * Validate complete model performance
 */
export function validateModel(
  predictions: number[],
  actuals: number[]
): ValidationMetrics {
  const rmse = calculateRelativeRMSE(predictions, actuals);
  const mae = calculateMAE(predictions, actuals);
  const r2 = calculateR2(predictions, actuals);
  const ci95 = calculate95CI(predictions, actuals);
  
  return {
    rmse,
    mae,
    r2,
    confidenceInterval95: ci95,
    fairnessDelta: 0 // Calculated separately in fairness analysis
  };
}

/**
 * Calculate Fairness Metrics (VF-FT-037)
 * Δ RMSE across demographic groups
 */
export function calculateFairnessMetrics(
  dataPoints: ValidationDataPoint[]
): FairnessMetrics {
  // Group by Fitzpatrick type
  const fitzpatrickGroups: Record<string, ValidationDataPoint[]> = {};
  dataPoints.forEach(dp => {
    if (!fitzpatrickGroups[dp.fitzpatrickType]) {
      fitzpatrickGroups[dp.fitzpatrickType] = [];
    }
    fitzpatrickGroups[dp.fitzpatrickType].push(dp);
  });
  
  // Group by BMI range
  const bmiGroups: Record<string, ValidationDataPoint[]> = {
    'underweight': [],
    'normal': [],
    'overweight': [],
    'obese': []
  };
  dataPoints.forEach(dp => {
    if (dp.bmi < 18.5) bmiGroups['underweight'].push(dp);
    else if (dp.bmi < 25) bmiGroups['normal'].push(dp);
    else if (dp.bmi < 30) bmiGroups['overweight'].push(dp);
    else bmiGroups['obese'].push(dp);
  });
  
  // Group by ethnicity
  const ethnicityGroups: Record<string, ValidationDataPoint[]> = {};
  dataPoints.forEach(dp => {
    if (!ethnicityGroups[dp.ethnicity]) {
      ethnicityGroups[dp.ethnicity] = [];
    }
    ethnicityGroups[dp.ethnicity].push(dp);
  });
  
  // Calculate RMSE for each group
  const fitzpatrickRMSE: Record<string, number> = {};
  Object.keys(fitzpatrickGroups).forEach(key => {
    const group = fitzpatrickGroups[key];
    fitzpatrickRMSE[key] = calculateRelativeRMSE(
      group.map(dp => dp.predicted),
      group.map(dp => dp.actual)
    );
  });
  
  const bmiRMSE: Record<string, number> = {};
  Object.keys(bmiGroups).forEach(key => {
    const group = bmiGroups[key];
    if (group.length > 0) {
      bmiRMSE[key] = calculateRelativeRMSE(
        group.map(dp => dp.predicted),
        group.map(dp => dp.actual)
      );
    }
  });
  
  const ethnicityRMSE: Record<string, number> = {};
  Object.keys(ethnicityGroups).forEach(key => {
    const group = ethnicityGroups[key];
    ethnicityRMSE[key] = calculateRelativeRMSE(
      group.map(dp => dp.predicted),
      group.map(dp => dp.actual)
    );
  });
  
  // Calculate max delta
  const allRMSE = [
    ...Object.values(fitzpatrickRMSE),
    ...Object.values(bmiRMSE),
    ...Object.values(ethnicityRMSE)
  ];
  const maxDelta = Math.max(...allRMSE) - Math.min(...allRMSE);
  
  return {
    fitzpatrickGroups: fitzpatrickRMSE,
    bmiGroups: bmiRMSE,
    ethnicityGroups: ethnicityRMSE,
    maxDelta
  };
}

/**
 * Check if model meets acceptance criteria
 */
export function meetsAcceptanceCriteria(
  metrics: ValidationMetrics,
  fairness: FairnessMetrics,
  rmseThreshold: number = 15,
  fairnessThreshold: number = 5
): { passes: boolean; reasons: string[] } {
  const reasons: string[] = [];
  
  if (metrics.rmse > rmseThreshold) {
    reasons.push(`RMSE ${metrics.rmse.toFixed(2)}% exceeds threshold ${rmseThreshold}%`);
  }
  
  if (metrics.confidenceInterval95[1] > rmseThreshold * 1.17) {
    reasons.push(`95% CI upper bound ${metrics.confidenceInterval95[1].toFixed(2)}% exceeds 17.5%`);
  }
  
  if (fairness.maxDelta > fairnessThreshold) {
    reasons.push(`Fairness delta ${fairness.maxDelta.toFixed(2)}% exceeds threshold ${fairnessThreshold}%`);
  }
  
  return {
    passes: reasons.length === 0,
    reasons
  };
}

/**
 * Generate validation report
 */
export function generateValidationReport(
  parameter: ParameterType,
  metrics: ValidationMetrics,
  fairness: FairnessMetrics
): string {
  const acceptance = meetsAcceptanceCriteria(metrics, fairness);
  
  return `
Forecura Vytalynx Fine-Tuning Validation Report
Parameter: ${parameter}
Generated: ${new Date().toISOString()}

PERFORMANCE METRICS:
- Relative RMSE: ${metrics.rmse.toFixed(2)}% ${metrics.rmse <= 15 ? '✓' : '✗'}
- MAE: ${metrics.mae.toFixed(3)}
- R²: ${metrics.r2.toFixed(4)}
- 95% CI: [${metrics.confidenceInterval95[0].toFixed(2)}%, ${metrics.confidenceInterval95[1].toFixed(2)}%]

FAIRNESS METRICS:
- Max Delta: ${fairness.maxDelta.toFixed(2)}% ${fairness.maxDelta <= 5 ? '✓' : '✗'}
- Fitzpatrick Groups: ${Object.entries(fairness.fitzpatrickGroups).map(([k, v]) => `${k}: ${v.toFixed(2)}%`).join(', ')}
- BMI Groups: ${Object.entries(fairness.bmiGroups).map(([k, v]) => `${k}: ${v.toFixed(2)}%`).join(', ')}
- Ethnicity Groups: ${Object.entries(fairness.ethnicityGroups).map(([k, v]) => `${k}: ${v.toFixed(2)}%`).join(', ')}

ACCEPTANCE: ${acceptance.passes ? '✓ PASSED' : '✗ FAILED'}
${acceptance.reasons.length > 0 ? '\nReasons:\n' + acceptance.reasons.map(r => `- ${r}`).join('\n') : ''}
  `.trim();
}
