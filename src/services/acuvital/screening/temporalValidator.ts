/**
 * IADL: Temporal Validator
 * 
 * Classifies anomaly temporal pattern:
 *   - acute: single spike
 *   - sustained: N consecutive spikes
 *   - drift: gradual trend
 * Thresholds from config.
 */

import type { PSLConfig, UserBaseline, TemporalResult, AnomalyTemporalType } from './types';

/**
 * Classify the temporal pattern of an anomaly based on recent values.
 */
export function classifyTemporalPattern(
  metric: string,
  currentValue: number,
  baseline: UserBaseline,
  config: PSLConfig
): TemporalResult {
  const rules = config.temporalRules;
  const values = baseline.recentValues;

  if (values.length < 2) {
    return { type: 'acute', consecutiveCount: 1 };
  }

  const bv = baseline.baselineValue;
  const allValues = [...values, currentValue];

  // Check sustained: count consecutive deviations from baseline
  let consecutiveCount = 0;
  for (let i = allValues.length - 1; i >= 0; i--) {
    const delta = bv !== 0 ? Math.abs((allValues[i] - bv) / bv) : 0;
    // Use a lower threshold for sustained (half the spike trigger)
    if (delta > 0.05) {
      consecutiveCount++;
    } else {
      break;
    }
  }

  if (consecutiveCount >= rules.sustained_count) {
    return { type: 'sustained', consecutiveCount };
  }

  // Check drift: linear trend over window
  const windowSize = Math.min(rules.drift_window_scans, allValues.length);
  if (windowSize >= 3) {
    const window = allValues.slice(allValues.length - windowSize);
    const slope = computeSlope(window);
    const normalizedSlope = bv !== 0 ? Math.abs(slope / bv) : Math.abs(slope);
    
    if (normalizedSlope >= rules.drift_min_trend) {
      return { type: 'drift', consecutiveCount, trendSlope: slope };
    }
  }

  return { type: 'acute', consecutiveCount: 1 };
}

/**
 * Simple linear regression slope.
 */
function computeSlope(values: number[]): number {
  const n = values.length;
  if (n < 2) return 0;
  
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += values[i];
    sumXY += i * values[i];
    sumX2 += i * i;
  }
  
  const denom = n * sumX2 - sumX * sumX;
  if (denom === 0) return 0;
  return (n * sumXY - sumX * sumY) / denom;
}
