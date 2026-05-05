/**
 * Principle #6: Learning Objective (Anti-R² Failure)
 * 
 * Do NOT optimize MSE alone. Use dual-objective learning:
 * - Error minimization (MSE)
 * - Rank preservation (Spearman / monotonic agreement)
 * 
 * Goal: Preserve slope and ordering, not false precision.
 */

import type {
  DualObjectiveResult,
  DualObjectiveConfig
} from '@/types/clinicalResponsibility';

// Default configuration
export const DEFAULT_DUAL_OBJECTIVE_CONFIG: DualObjectiveConfig = {
  mseWeight: 0.5,
  rankWeight: 0.5,
  minSpearmanRho: 0.6,
  slopeTolerancePct: 20
};

/**
 * Calculate Mean Squared Error
 */
function calculateMSE(predictions: number[], targets: number[]): number {
  if (predictions.length !== targets.length || predictions.length === 0) {
    return Infinity;
  }
  
  const sumSquaredErrors = predictions.reduce((sum, pred, i) => {
    return sum + Math.pow(pred - targets[i], 2);
  }, 0);
  
  return sumSquaredErrors / predictions.length;
}

/**
 * Calculate Spearman Rank Correlation Coefficient
 */
function calculateSpearmanRho(predictions: number[], targets: number[]): number {
  if (predictions.length !== targets.length || predictions.length < 2) {
    return 0;
  }
  
  const n = predictions.length;
  
  // Create ranks
  const rankArray = (arr: number[]): number[] => {
    const sorted = [...arr].map((val, idx) => ({ val, idx })).sort((a, b) => a.val - b.val);
    const ranks = new Array(n);
    for (let i = 0; i < n; i++) {
      ranks[sorted[i].idx] = i + 1;
    }
    return ranks;
  };
  
  const predRanks = rankArray(predictions);
  const targetRanks = rankArray(targets);
  
  // Calculate d² sum
  let dSquaredSum = 0;
  for (let i = 0; i < n; i++) {
    const d = predRanks[i] - targetRanks[i];
    dSquaredSum += d * d;
  }
  
  // Spearman formula: 1 - (6 * Σd²) / (n * (n² - 1))
  const rho = 1 - (6 * dSquaredSum) / (n * (n * n - 1));
  
  return rho;
}

/**
 * Calculate Monotonic Agreement (fraction of pairs with correct ordering)
 */
function calculateMonotonicAgreement(predictions: number[], targets: number[]): number {
  if (predictions.length < 2) return 1;
  
  let concordant = 0;
  let discordant = 0;
  let ties = 0;
  
  const n = predictions.length;
  
  for (let i = 0; i < n - 1; i++) {
    for (let j = i + 1; j < n; j++) {
      const predDiff = predictions[i] - predictions[j];
      const targetDiff = targets[i] - targets[j];
      
      if (predDiff * targetDiff > 0) {
        concordant++;
      } else if (predDiff * targetDiff < 0) {
        discordant++;
      } else {
        ties++;
      }
    }
  }
  
  const totalPairs = concordant + discordant + ties;
  if (totalPairs === 0) return 1;
  
  return concordant / (concordant + discordant);
}

/**
 * Check if slope is preserved
 */
function checkSlopePreservation(
  predictions: number[],
  targets: number[],
  tolerancePct: number
): boolean {
  if (predictions.length < 2 || targets.length < 2) return true;
  
  // Calculate linear regression slopes
  const mean = (arr: number[]) => arr.reduce((a, b) => a + b, 0) / arr.length;
  
  const predMean = mean(predictions);
  const targetMean = mean(targets);
  
  // Calculate slopes using least squares
  let predNumerator = 0, predDenominator = 0;
  let targetNumerator = 0, targetDenominator = 0;
  
  const indices = predictions.map((_, i) => i);
  const indexMean = mean(indices);
  
  for (let i = 0; i < predictions.length; i++) {
    predNumerator += (i - indexMean) * (predictions[i] - predMean);
    predDenominator += Math.pow(i - indexMean, 2);
    targetNumerator += (i - indexMean) * (targets[i] - targetMean);
    targetDenominator += Math.pow(i - indexMean, 2);
  }
  
  const predSlope = predDenominator !== 0 ? predNumerator / predDenominator : 0;
  const targetSlope = targetDenominator !== 0 ? targetNumerator / targetDenominator : 0;
  
  // Check if slopes are within tolerance
  if (targetSlope === 0) {
    return Math.abs(predSlope) < 0.1; // Near-zero slope tolerance
  }
  
  const slopeDiffPct = Math.abs((predSlope - targetSlope) / targetSlope) * 100;
  return slopeDiffPct <= tolerancePct;
}

/**
 * Main dual-objective evaluation function
 */
export function evaluateDualObjective(
  predictions: number[],
  targets: number[],
  config: DualObjectiveConfig = DEFAULT_DUAL_OBJECTIVE_CONFIG
): DualObjectiveResult {
  const auditLog: string[] = [];
  const timestamp = new Date().toISOString();
  
  auditLog.push(`[${timestamp}] Dual-objective evaluation started`);
  auditLog.push(`[${timestamp}] Samples: ${predictions.length}, Config: MSE weight=${config.mseWeight}, Rank weight=${config.rankWeight}`);
  
  // Calculate MSE
  const mse = calculateMSE(predictions, targets);
  auditLog.push(`[${timestamp}] MSE: ${mse.toFixed(4)}`);
  
  // Calculate Spearman Rho
  const spearmanRho = calculateSpearmanRho(predictions, targets);
  auditLog.push(`[${timestamp}] Spearman Rho: ${spearmanRho.toFixed(4)} (min required: ${config.minSpearmanRho})`);
  
  // Calculate Monotonic Agreement
  const monotonicAgreement = calculateMonotonicAgreement(predictions, targets);
  auditLog.push(`[${timestamp}] Monotonic Agreement: ${(monotonicAgreement * 100).toFixed(1)}%`);
  
  // Check slope preservation
  const slopePreserved = checkSlopePreservation(predictions, targets, config.slopeTolerancePct);
  auditLog.push(`[${timestamp}] Slope Preserved: ${slopePreserved} (tolerance: ${config.slopeTolerancePct}%)`);
  
  // Check ordering preservation
  const orderingPreserved = spearmanRho >= config.minSpearmanRho;
  auditLog.push(`[${timestamp}] Ordering Preserved: ${orderingPreserved}`);
  
  // Calculate combined score
  // Normalize MSE to 0-1 scale (lower is better, so we use 1/(1+mse))
  const normalizedMSE = 1 / (1 + mse);
  // Normalize Spearman to 0-1 scale (handle negative values)
  const normalizedRho = (spearmanRho + 1) / 2;
  
  const combinedScore = (config.mseWeight * normalizedMSE) + (config.rankWeight * normalizedRho);
  auditLog.push(`[${timestamp}] Combined Score: ${combinedScore.toFixed(4)}`);
  
  // Warnings for poor performance
  if (!orderingPreserved) {
    auditLog.push(`[${timestamp}] WARNING: Ordering not preserved - Spearman Rho below threshold`);
  }
  if (!slopePreserved) {
    auditLog.push(`[${timestamp}] WARNING: Slope not preserved - predictions may have different trend`);
  }
  
  auditLog.push(`[${timestamp}] Dual-objective evaluation completed`);
  
  return {
    mse,
    spearmanRho,
    monotonicAgreement,
    slopePreserved,
    orderingPreserved,
    combinedScore,
    mseWeight: config.mseWeight,
    rankWeight: config.rankWeight,
    auditLog
  };
}

/**
 * Check if model meets minimum dual-objective criteria
 */
export function meetsDualObjectiveCriteria(result: DualObjectiveResult): boolean {
  return result.orderingPreserved && result.slopePreserved && result.spearmanRho > 0.5;
}

/**
 * Get improvement suggestions based on dual-objective result
 */
export function getImprovementSuggestions(result: DualObjectiveResult): string[] {
  const suggestions: string[] = [];
  
  if (!result.orderingPreserved) {
    suggestions.push('Increase rank preservation weight in training objective');
    suggestions.push('Consider using pairwise ranking loss');
  }
  
  if (!result.slopePreserved) {
    suggestions.push('Apply monotonic calibration to predictions');
    suggestions.push('Check for range compression in model outputs');
  }
  
  if (result.mse > 100) {
    suggestions.push('Model error is high - consider interval or ordinal output');
  }
  
  if (result.spearmanRho < 0.3) {
    suggestions.push('Very low rank correlation - regression may not be appropriate for this signal');
  }
  
  return suggestions;
}
