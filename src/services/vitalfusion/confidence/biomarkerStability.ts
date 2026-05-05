/**
 * Module 6: Biomarker Stability Governance
 * 
 * Formula: BSS = 1 − (Short-Term Variance ÷ Expected Biological Variance)
 * 
 * Enforces longitudinal stability constraints for slow-changing biomarkers
 * Penalizes implausible short-term fluctuations
 * Classifies confidence into: High (trend-consistent), Moderate (cross-sectional), Low (insufficient history)
 */

import type { BiomarkerStabilityScore, BiomarkersInput } from './types';

// Expected biological variance for slow-changing biomarkers
// These represent maximum expected change over different time periods
interface BiologicalVariance {
  daily: number;      // Max expected change per day
  weekly: number;     // Max expected change per week
  monthly: number;    // Max expected change per month
  unit: string;
}

const EXPECTED_BIOLOGICAL_VARIANCE: Record<string, BiologicalVariance> = {
  hemoglobin: {
    daily: 0.3,      // g/dL per day
    weekly: 0.8,     // g/dL per week
    monthly: 1.5,    // g/dL per month
    unit: 'g/dL'
  },
  hbA1c: {
    daily: 0.05,     // % per day
    weekly: 0.1,     // % per week
    monthly: 0.3,    // % per month (HbA1c reflects ~3 month average)
    unit: '%'
  },
  cholesterol: {
    daily: 10,       // mg/dL per day
    weekly: 20,      // mg/dL per week
    monthly: 40,     // mg/dL per month
    unit: 'mg/dL'
  },
  glucose: {
    daily: 50,       // mg/dL per day (glucose is more volatile)
    weekly: 60,      // mg/dL per week
    monthly: 70,     // mg/dL per month
    unit: 'mg/dL'
  }
};

// In-memory storage for biomarker history (per user)
interface BiomarkerHistory {
  values: number[];
  timestamps: number[];
}

const biomarkerHistories: Map<string, BiomarkerHistory> = new Map();

/**
 * Compute Biomarker Stability Score for a single biomarker
 */
export function computeBiomarkerStability(
  biomarker: string,
  currentValue: number,
  userId: string
): BiomarkerStabilityScore {
  const historyKey = `${userId}_${biomarker}`;
  const now = Date.now();
  
  // Get or create history
  let history = biomarkerHistories.get(historyKey);
  if (!history) {
    history = { values: [], timestamps: [] };
    biomarkerHistories.set(historyKey, history);
  }

  // Add current value
  history.values.push(currentValue);
  history.timestamps.push(now);

  // Keep only last 30 days of history
  const thirtyDaysAgo = now - (30 * 24 * 60 * 60 * 1000);
  while (history.timestamps.length > 0 && history.timestamps[0] < thirtyDaysAgo) {
    history.timestamps.shift();
    history.values.shift();
  }

  const expectedVariance = EXPECTED_BIOLOGICAL_VARIANCE[biomarker.toLowerCase()];
  if (!expectedVariance) {
    // Unknown biomarker - return neutral score
    return {
      score: 0.7,
      biomarker,
      shortTermVariance: 0,
      expectedBiologicalVariance: 0,
      stabilityClass: 'moderate',
      trendConsistent: true,
      historyDepth: history.values.length
    };
  }

  // Insufficient history
  if (history.values.length < 2) {
    return {
      score: 0.5,
      biomarker,
      shortTermVariance: 0,
      expectedBiologicalVariance: expectedVariance.weekly,
      stabilityClass: 'low',
      trendConsistent: true,
      historyDepth: history.values.length
    };
  }

  // Calculate short-term variance (last 7 days or available history)
  const oneWeekAgo = now - (7 * 24 * 60 * 60 * 1000);
  const recentValues = history.values.filter((_, i) => history.timestamps[i] >= oneWeekAgo);
  
  let shortTermVariance = 0;
  if (recentValues.length >= 2) {
    // Calculate max change in recent values
    const maxRecent = Math.max(...recentValues);
    const minRecent = Math.min(...recentValues);
    shortTermVariance = maxRecent - minRecent;
  }

  // BSS Formula: 1 − (Short-Term Variance ÷ Expected Biological Variance)
  const rawBSS = 1 - (shortTermVariance / expectedVariance.weekly);
  const score = Math.max(0, Math.min(1, rawBSS));

  // Determine stability class
  let stabilityClass: 'high' | 'moderate' | 'low';
  if (score >= 0.8 && history.values.length >= 5) {
    stabilityClass = 'high';
  } else if (score >= 0.5 || history.values.length >= 3) {
    stabilityClass = 'moderate';
  } else {
    stabilityClass = 'low';
  }

  // Check trend consistency (linear regression direction)
  const trendConsistent = checkTrendConsistency(history.values, currentValue);

  return {
    score: Math.round(score * 100) / 100,
    biomarker,
    shortTermVariance: Math.round(shortTermVariance * 100) / 100,
    expectedBiologicalVariance: expectedVariance.weekly,
    stabilityClass,
    trendConsistent,
    historyDepth: history.values.length
  };
}

/**
 * Check if current value is consistent with recent trend
 */
function checkTrendConsistency(values: number[], currentValue: number): boolean {
  if (values.length < 3) return true;
  
  // Simple trend check: is current value within expected direction?
  const recent = values.slice(-3);
  const trend = recent[recent.length - 1] - recent[0];
  const expectedDirection = trend > 0 ? 'increasing' : trend < 0 ? 'decreasing' : 'stable';
  
  const previousValue = values[values.length - 2];
  const currentDirection = currentValue > previousValue ? 'increasing' : 
                           currentValue < previousValue ? 'decreasing' : 'stable';
  
  // Allow some flexibility - only flag major reversals
  if (expectedDirection === 'increasing' && currentDirection === 'decreasing') {
    const reversal = previousValue - currentValue;
    return reversal < Math.abs(trend) * 0.5; // Allow 50% reversal
  }
  if (expectedDirection === 'decreasing' && currentDirection === 'increasing') {
    const reversal = currentValue - previousValue;
    return reversal < Math.abs(trend) * 0.5;
  }
  
  return true;
}

/**
 * Compute aggregate Biomarker Stability Score
 */
export function computeAggregateBiomarkerStability(
  biomarkers: BiomarkersInput,
  userId: string
): Record<string, BiomarkerStabilityScore> {
  const results: Record<string, BiomarkerStabilityScore> = {};
  
  if (biomarkers.hemoglobin !== undefined) {
    results.hemoglobin = computeBiomarkerStability('hemoglobin', biomarkers.hemoglobin, userId);
  }
  if (biomarkers.hbA1c !== undefined) {
    results.hbA1c = computeBiomarkerStability('hbA1c', biomarkers.hbA1c, userId);
  }
  if (biomarkers.cholesterol !== undefined) {
    results.cholesterol = computeBiomarkerStability('cholesterol', biomarkers.cholesterol, userId);
  }
  if (biomarkers.glucose !== undefined) {
    results.glucose = computeBiomarkerStability('glucose', biomarkers.glucose, userId);
  }
  
  return results;
}

/**
 * Get average BSS across all biomarkers
 */
export function getAverageBiomarkerStability(
  stabilityScores: Record<string, BiomarkerStabilityScore>
): number {
  const scores = Object.values(stabilityScores);
  if (scores.length === 0) return 0.7; // Default neutral
  
  return scores.reduce((sum, s) => sum + s.score, 0) / scores.length;
}

/**
 * Reset biomarker history for a user
 */
export function resetBiomarkerHistory(userId: string): void {
  const keysToDelete: string[] = [];
  biomarkerHistories.forEach((_, key) => {
    if (key.startsWith(userId)) {
      keysToDelete.push(key);
    }
  });
  keysToDelete.forEach(key => biomarkerHistories.delete(key));
}

/**
 * Get stability feedback
 */
export function getBiomarkerStabilityFeedback(
  stabilityScores: Record<string, BiomarkerStabilityScore>
): string[] {
  const feedback: string[] = [];
  
  for (const [biomarker, stability] of Object.entries(stabilityScores)) {
    if (stability.stabilityClass === 'low') {
      feedback.push(`${biomarker}: Insufficient history for trend analysis.`);
    } else if (!stability.trendConsistent) {
      feedback.push(`${biomarker}: Recent reading shows unexpected change from trend.`);
    }
  }
  
  return feedback;
}
