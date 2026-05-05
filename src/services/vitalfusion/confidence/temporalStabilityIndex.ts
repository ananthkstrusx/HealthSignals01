/**
 * Module 2: Temporal Stability Index (TSI)
 * 
 * Enhanced Formula: TSI = Base_TSI × (1 + Stability_Reward)
 * Where Base_TSI = 1 − (Std Dev of Signal Change ÷ Max Physiological Variance)
 * 
 * Scientific Enhancement:
 * - Stability Reward (Time-series reliability): Sustained stability indicates low measurement noise
 */

import type { TemporalStabilityIndex, VitalsInput } from './types';
import { calculateStabilityReward } from './scientificBonuses';

// Maximum physiological variance per parameter (per second rate of change)
const MAX_PHYSIOLOGICAL_VARIANCE: Record<string, number> = {
  heartRate: 15,
  respiratoryRate: 5,
  hrv: 30,
  spO2: 5,
  systolicBP: 20,
  diastolicBP: 15
};

// Rolling window storage with duration tracking
const temporalWindows: Map<string, { 
  values: number[]; 
  timestamps: number[];
  stableStartTime?: number;
  sustainedStableDuration: number;
}> = new Map();

// Extended interface for enhanced TSI output
export interface EnhancedTemporalStabilityIndex extends TemporalStabilityIndex {
  stabilityReward: number;
  sustainedStableDurationMs: number;
}

/**
 * Compute Temporal Stability Index with scientific stability reward
 */
export function computeTemporalStabilityIndex(
  parameter: string,
  currentValue: number,
  userId: string,
  windowDurationMs: number = 20000
): EnhancedTemporalStabilityIndex {
  const windowKey = `${userId}_${parameter}`;
  const now = Date.now();
  
  let window = temporalWindows.get(windowKey);
  if (!window) {
    window = { values: [], timestamps: [], sustainedStableDuration: 0 };
    temporalWindows.set(windowKey, window);
  }

  window.values.push(currentValue);
  window.timestamps.push(now);

  const cutoff = now - windowDurationMs;
  while (window.timestamps.length > 0 && window.timestamps[0] < cutoff) {
    window.timestamps.shift();
    window.values.shift();
  }

  if (window.values.length < 2) {
    return {
      score: 0.75, // Higher neutral when insufficient data (was 0.5)
      signalChangeStdDev: 0,
      maxPhysiologicalVariance: MAX_PHYSIOLOGICAL_VARIANCE[parameter] || 10,
      artifactsDetected: 0,
      windowDurationMs,
      stabilityReward: 0,
      sustainedStableDurationMs: 0
    };
  }

  const changes: number[] = [];
  let artifactsDetected = 0;
  const maxVariance = MAX_PHYSIOLOGICAL_VARIANCE[parameter] || 10;

  for (let i = 1; i < window.values.length; i++) {
    const change = Math.abs(window.values[i] - window.values[i - 1]);
    changes.push(change);
    if (change > maxVariance * 1.5) {
      artifactsDetected++;
    }
  }

  const meanChange = changes.reduce((a, b) => a + b, 0) / changes.length;
  const varianceOfChanges = changes.reduce((sum, c) => sum + Math.pow(c - meanChange, 2), 0) / changes.length;
  const signalChangeStdDev = Math.sqrt(varianceOfChanges);

  // Base TSI Formula
  const rawTSI = 1 - (signalChangeStdDev / maxVariance);
  const artifactPenalty = artifactsDetected * 0.05; // Reduced penalty (was 0.1)
  const baseTSI = Math.max(0, Math.min(1, rawTSI - artifactPenalty));

  // Track sustained stability duration
  const STABILITY_THRESHOLD = 0.80;
  if (baseTSI >= STABILITY_THRESHOLD) {
    if (!window.stableStartTime) {
      window.stableStartTime = now;
    }
    window.sustainedStableDuration = now - window.stableStartTime;
  } else {
    window.stableStartTime = undefined;
    window.sustainedStableDuration = 0;
  }

  // Calculate stability reward (scientific enhancement)
  const stabilityReward = calculateStabilityReward({
    tsiScore: baseTSI,
    sustainedDurationMs: window.sustainedStableDuration
  });

  // Apply stability reward
  const enhancedTSI = baseTSI * (1 + stabilityReward);
  const finalScore = Math.max(0, Math.min(1, enhancedTSI));

  return {
    score: Math.round(finalScore * 100) / 100,
    signalChangeStdDev: Math.round(signalChangeStdDev * 100) / 100,
    maxPhysiologicalVariance: maxVariance,
    artifactsDetected,
    windowDurationMs,
    stabilityReward: Math.round(stabilityReward * 100) / 100,
    sustainedStableDurationMs: window.sustainedStableDuration
  };
}

/**
 * Compute aggregate TSI across all vital parameters
 */
export function computeAggregateTSI(
  vitals: VitalsInput,
  userId: string,
  windowDurationMs: number = 20000
): TemporalStabilityIndex {
  const scores: number[] = [];
  let totalArtifacts = 0;
  let totalStdDev = 0;
  let count = 0;

  const parameters: { key: keyof VitalsInput; value: number | undefined }[] = [
    { key: 'heartRate', value: vitals.heartRate },
    { key: 'respiratoryRate', value: vitals.respiratoryRate },
    { key: 'hrv', value: vitals.hrv },
    { key: 'spO2', value: vitals.spO2 },
    { key: 'systolicBP', value: vitals.systolicBP },
    { key: 'diastolicBP', value: vitals.diastolicBP }
  ];

  for (const param of parameters) {
    if (param.value !== undefined && param.value > 0) {
      const tsi = computeTemporalStabilityIndex(
        param.key,
        param.value,
        userId,
        windowDurationMs
      );
      scores.push(tsi.score);
      totalArtifacts += tsi.artifactsDetected;
      totalStdDev += tsi.signalChangeStdDev;
      count++;
    }
  }

  if (count === 0) {
    return {
      score: 0.5,
      signalChangeStdDev: 0,
      maxPhysiologicalVariance: 10,
      artifactsDetected: 0,
      windowDurationMs
    };
  }

  const avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;

  return {
    score: Math.round(avgScore * 100) / 100,
    signalChangeStdDev: Math.round(totalStdDev / count * 100) / 100,
    maxPhysiologicalVariance: 10,
    artifactsDetected: totalArtifacts,
    windowDurationMs
  };
}

/**
 * Reset temporal windows for a user (call on new scan session)
 */
export function resetTemporalWindows(userId: string): void {
  const keysToDelete: string[] = [];
  temporalWindows.forEach((_, key) => {
    if (key.startsWith(userId)) {
      keysToDelete.push(key);
    }
  });
  keysToDelete.forEach(key => temporalWindows.delete(key));
}

/**
 * Clear all temporal windows
 */
export function clearAllTemporalWindows(): void {
  temporalWindows.clear();
}
