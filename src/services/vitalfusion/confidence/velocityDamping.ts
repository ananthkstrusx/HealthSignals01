/**
 * Module 9: Velocity Damping Score
 * 
 * Applies confidence penalties/bonuses based on rate of change (velocity) of biomarkers.
 * When velocity > threshold, apply confidence penalty (rapid changes are less reliable).
 * When velocity is stable (<1%/day), apply confidence bonus.
 * 
 * Scientific basis: Rapid physiological changes indicate non-steady-state conditions
 * where optical estimation accuracy decreases.
 */

import type { BiomarkersInput, VitalsInput } from './types';

export interface VelocityMetrics {
  direction: number;        // First derivative: +1 = improving, -1 = declining, 0 = stable
  velocity: number;         // Absolute rate of change per day (normalized 0-1)
  persistence: number;      // Days the current trend has persisted
  persistenceLabel: 'transient' | 'short-term' | 'established' | 'chronic';
}

export interface VelocityDampingResult {
  score: number;            // 0-1 damping multiplier (1 = no damping, <1 = penalty)
  velocityMetrics: Record<string, VelocityMetrics>;
  overallVelocity: number;
  dampingReason: string;
}

// Thresholds for velocity-based confidence adjustment
const VELOCITY_THRESHOLDS = {
  highVelocityPenalty: 0.05,    // >5% change/day = penalty
  moderateVelocity: 0.03,       // 3-5% change/day = slight penalty
  stableVelocityBonus: 0.01,   // <1% change/day = bonus
};

// Biomarker-specific velocity tolerances (per day)
const BIOMARKER_VELOCITY_TOLERANCE: Record<string, number> = {
  heartRate: 10,        // bpm/day - HR can change more
  spO2: 2,              // %/day - SpO2 is stable
  hrv: 15,              // ms/day - HRV can vary
  systolicBP: 10,       // mmHg/day
  diastolicBP: 8,       // mmHg/day
  hemoglobin: 0.5,      // g/dL/day - very stable
  hbA1c: 0.1,           // %/day - extremely stable (3-month average)
  glucose: 30,          // mg/dL/day - can fluctuate
  cholesterol: 10,      // mg/dL/day - moderately stable
};

// In-memory storage for historical values (per user per biomarker)
interface VelocityHistory {
  values: number[];
  timestamps: number[];
}

const velocityHistories: Map<string, VelocityHistory> = new Map();

/**
 * Calculate velocity metrics for a single parameter
 */
export function calculateVelocityMetrics(
  parameter: string,
  currentValue: number,
  userId: string
): VelocityMetrics {
  const historyKey = `${userId}_velocity_${parameter}`;
  const now = Date.now();
  
  // Get or create history
  let history = velocityHistories.get(historyKey);
  if (!history) {
    history = { values: [], timestamps: [] };
    velocityHistories.set(historyKey, history);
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

  // Need at least 2 points for velocity calculation
  if (history.values.length < 2) {
    return {
      direction: 0,
      velocity: 0,
      persistence: 0,
      persistenceLabel: 'transient'
    };
  }

  // Calculate first derivative (direction)
  const recentValues = history.values.slice(-5); // Last 5 readings
  const recentTimestamps = history.timestamps.slice(-5);
  
  // Linear regression for trend direction
  const n = recentValues.length;
  const xMean = recentTimestamps.reduce((a, b) => a + b, 0) / n;
  const yMean = recentValues.reduce((a, b) => a + b, 0) / n;
  
  let numerator = 0;
  let denominator = 0;
  for (let i = 0; i < n; i++) {
    numerator += (recentTimestamps[i] - xMean) * (recentValues[i] - yMean);
    denominator += Math.pow(recentTimestamps[i] - xMean, 2);
  }
  
  const slope = denominator !== 0 ? numerator / denominator : 0;
  const direction = slope > 0 ? 1 : slope < 0 ? -1 : 0;
  
  // Calculate velocity (normalized by tolerance)
  const tolerance = BIOMARKER_VELOCITY_TOLERANCE[parameter] || 10;
  const lastIdx = history.values.length - 1;
  const prevIdx = Math.max(0, lastIdx - 1);
  const timeDiffDays = (history.timestamps[lastIdx] - history.timestamps[prevIdx]) / (24 * 60 * 60 * 1000);
  const valueDiff = Math.abs(history.values[lastIdx] - history.values[prevIdx]);
  const rawVelocity = timeDiffDays > 0 ? valueDiff / timeDiffDays : 0;
  const normalizedVelocity = Math.min(1, rawVelocity / tolerance);

  // Calculate persistence (consecutive same-direction changes)
  let persistence = 0;
  let currentDirection = direction;
  for (let i = history.values.length - 1; i > 0 && persistence < 30; i--) {
    const change = history.values[i] - history.values[i - 1];
    const changeDir = change > 0 ? 1 : change < 0 ? -1 : 0;
    if (changeDir === 0 || changeDir === currentDirection) {
      persistence++;
    } else {
      break;
    }
  }

  // Label persistence
  let persistenceLabel: 'transient' | 'short-term' | 'established' | 'chronic';
  if (persistence < 3) persistenceLabel = 'transient';
  else if (persistence < 7) persistenceLabel = 'short-term';
  else if (persistence < 30) persistenceLabel = 'established';
  else persistenceLabel = 'chronic';

  return {
    direction,
    velocity: Math.round(normalizedVelocity * 1000) / 1000,
    persistence,
    persistenceLabel
  };
}

/**
 * Compute aggregate velocity damping score
 */
export function computeVelocityDampingScore(
  vitals: VitalsInput,
  biomarkers: BiomarkersInput,
  userId: string
): VelocityDampingResult {
  const velocityMetrics: Record<string, VelocityMetrics> = {};
  const velocities: number[] = [];

  // Process vitals
  if (vitals.heartRate !== undefined) {
    velocityMetrics.heartRate = calculateVelocityMetrics('heartRate', vitals.heartRate, userId);
    velocities.push(velocityMetrics.heartRate.velocity);
  }
  if (vitals.spO2 !== undefined) {
    velocityMetrics.spO2 = calculateVelocityMetrics('spO2', vitals.spO2, userId);
    velocities.push(velocityMetrics.spO2.velocity);
  }
  if (vitals.hrv !== undefined) {
    velocityMetrics.hrv = calculateVelocityMetrics('hrv', vitals.hrv, userId);
    velocities.push(velocityMetrics.hrv.velocity);
  }
  if (vitals.systolicBP !== undefined) {
    velocityMetrics.systolicBP = calculateVelocityMetrics('systolicBP', vitals.systolicBP, userId);
    velocities.push(velocityMetrics.systolicBP.velocity);
  }
  if (vitals.diastolicBP !== undefined) {
    velocityMetrics.diastolicBP = calculateVelocityMetrics('diastolicBP', vitals.diastolicBP, userId);
    velocities.push(velocityMetrics.diastolicBP.velocity);
  }

  // Process biomarkers
  if (biomarkers.hemoglobin !== undefined) {
    velocityMetrics.hemoglobin = calculateVelocityMetrics('hemoglobin', biomarkers.hemoglobin, userId);
    velocities.push(velocityMetrics.hemoglobin.velocity);
  }
  if (biomarkers.hbA1c !== undefined) {
    velocityMetrics.hbA1c = calculateVelocityMetrics('hbA1c', biomarkers.hbA1c, userId);
    velocities.push(velocityMetrics.hbA1c.velocity);
  }
  if (biomarkers.glucose !== undefined) {
    velocityMetrics.glucose = calculateVelocityMetrics('glucose', biomarkers.glucose, userId);
    velocities.push(velocityMetrics.glucose.velocity);
  }
  if (biomarkers.cholesterol !== undefined) {
    velocityMetrics.cholesterol = calculateVelocityMetrics('cholesterol', biomarkers.cholesterol, userId);
    velocities.push(velocityMetrics.cholesterol.velocity);
  }

  // Calculate overall velocity (max of all parameters)
  const overallVelocity = velocities.length > 0 ? Math.max(...velocities) : 0;

  // Calculate damping score
  let score = 1.0;
  let dampingReason = 'Stable velocity - no damping applied';

  if (overallVelocity > VELOCITY_THRESHOLDS.highVelocityPenalty * 20) {
    // High velocity = significant penalty (0.7-0.85 multiplier)
    score = 0.7 + (0.15 * (1 - Math.min(1, overallVelocity)));
    dampingReason = 'High velocity detected - significant confidence damping applied';
  } else if (overallVelocity > VELOCITY_THRESHOLDS.moderateVelocity * 20) {
    // Moderate velocity = slight penalty (0.85-0.95 multiplier)
    score = 0.85 + (0.1 * (1 - overallVelocity / (VELOCITY_THRESHOLDS.highVelocityPenalty * 20)));
    dampingReason = 'Moderate velocity - slight confidence damping applied';
  } else if (overallVelocity < VELOCITY_THRESHOLDS.stableVelocityBonus * 20) {
    // Stable velocity = small bonus (1.03-1.05 multiplier)
    score = 1.03 + (0.02 * (1 - overallVelocity / (VELOCITY_THRESHOLDS.stableVelocityBonus * 20)));
    dampingReason = 'Low velocity - stability bonus applied';
  }

  return {
    score: Math.round(Math.min(1.05, Math.max(0.7, score)) * 1000) / 1000,
    velocityMetrics,
    overallVelocity: Math.round(overallVelocity * 1000) / 1000,
    dampingReason
  };
}

/**
 * Reset velocity history for a user
 */
export function resetVelocityHistory(userId: string): void {
  const keysToDelete: string[] = [];
  velocityHistories.forEach((_, key) => {
    if (key.startsWith(`${userId}_velocity_`)) {
      keysToDelete.push(key);
    }
  });
  keysToDelete.forEach(key => velocityHistories.delete(key));
}
