/**
 * IADL: Spike Detection Engine
 * 
 * Computes relative delta and z-score from personal baseline.
 * Spike score = config-weighted blend.
 * All thresholds from DB.
 */

import type { PSLConfig, UserBaseline, SpikeResult } from './types';

/**
 * Detect spike for a single metric against its baseline.
 */
export function detectSpike(
  metric: string,
  currentValue: number,
  baseline: UserBaseline,
  config: PSLConfig,
  testingMode: boolean = false
): SpikeResult {
  const bv = baseline.baselineValue;
  
  // Relative change
  const delta = bv !== 0 ? (currentValue - bv) / Math.abs(bv) : 0;

  // Z-score
  const zScore = baseline.stdValue > 0
    ? (currentValue - baseline.meanValue) / baseline.stdValue
    : 0;

  // Spike score = weighted blend
  const w = config.spikeWeights;
  const spikeScore = w.delta_weight * Math.abs(delta) + w.z_weight * Math.abs(zScore);

  // Check threshold
  const thresholdConfig = config.spikeThresholds[metric];
  let triggered = false;

  if (thresholdConfig) {
    let trigger = Math.abs(thresholdConfig.delta_trigger);
    
    // Testing mode: lower thresholds
    if (testingMode && config.testingOverrides.lower_spike_factor) {
      trigger *= config.testingOverrides.lower_spike_factor;
    }

    // For negative triggers (drops like HRV), check if delta is sufficiently negative
    if (thresholdConfig.delta_trigger < 0) {
      triggered = delta <= thresholdConfig.delta_trigger * (testingMode ? config.testingOverrides.lower_spike_factor : 1);
    } else {
      triggered = Math.abs(delta) >= trigger;
    }

    // Also trigger on high z-score (>2σ)
    if (Math.abs(zScore) >= 2) {
      triggered = true;
    }
  }

  return {
    metric,
    currentValue,
    baselineValue: bv,
    delta,
    zScore,
    spikeScore,
    triggered,
  };
}
