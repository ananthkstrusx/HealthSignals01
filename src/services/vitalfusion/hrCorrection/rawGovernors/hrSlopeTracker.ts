/**
 * HR Slope Tracker
 * id: spectrasense.hr.hr_slope_tracker
 * 
 * Tracks HR changes over time to compute slope (rate of change).
 * Used by the Rest State Gate to ensure HR is stable (< 1 BPM per 10 seconds).
 * 
 * Uses linear regression over a rolling 30-second window.
 */

import { RAW_GOVERNOR_IDS } from './types';

// ════════════════════════════════════════════════════════════════════════
// CONFIGURATION
// ════════════════════════════════════════════════════════════════════════

export const HR_SLOPE_CONFIG = {
  // Rolling window for HR history (30 seconds)
  HISTORY_WINDOW_MS: 30000,
  // Maximum slope allowed for rest state (BPM per 10 seconds)
  MAX_SLOPE_BPM_PER_10S: 1.0,
  // Minimum entries required for slope calculation
  MIN_ENTRIES: 3
};

// ════════════════════════════════════════════════════════════════════════
// TYPES
// ════════════════════════════════════════════════════════════════════════

interface HRHistoryEntry {
  hr: number;
  timestamp: number;
}

export interface HRSlopeResult {
  slope: number;              // BPM per 10 seconds (absolute value)
  direction: 'increasing' | 'decreasing' | 'stable';
  rawSlope: number;           // Signed slope (BPM per second)
  entriesUsed: number;
  windowDurationMs: number;
  passed: boolean;            // slope < MAX_SLOPE
  threshold: number;
}

// ════════════════════════════════════════════════════════════════════════
// MODULE STATE
// ════════════════════════════════════════════════════════════════════════

let hrHistory: HRHistoryEntry[] = [];

// ════════════════════════════════════════════════════════════════════════
// FUNCTIONS
// ════════════════════════════════════════════════════════════════════════

/**
 * Record HR value for slope tracking.
 * Call this on each HR update.
 */
export function recordHRForSlope(hr: number): void {
  const now = Date.now();
  hrHistory.push({ hr, timestamp: now });
  
  // Prune entries outside the window
  hrHistory = hrHistory.filter(
    entry => now - entry.timestamp <= HR_SLOPE_CONFIG.HISTORY_WINDOW_MS
  );
}

/**
 * Compute HR slope using linear regression.
 * Returns the rate of HR change in BPM per 10 seconds.
 * 
 * Linear regression formula:
 * slope = (n*Σxy - Σx*Σy) / (n*Σx² - (Σx)²)
 * where x = time (seconds), y = HR (BPM)
 */
export function computeHRSlope(): HRSlopeResult {
  const now = Date.now();
  
  // Prune old entries first
  hrHistory = hrHistory.filter(
    entry => now - entry.timestamp <= HR_SLOPE_CONFIG.HISTORY_WINDOW_MS
  );
  
  // Check minimum entries
  if (hrHistory.length < HR_SLOPE_CONFIG.MIN_ENTRIES) {
    return {
      slope: 0,
      direction: 'stable',
      rawSlope: 0,
      entriesUsed: hrHistory.length,
      windowDurationMs: 0,
      passed: true,  // Not enough data = assume stable
      threshold: HR_SLOPE_CONFIG.MAX_SLOPE_BPM_PER_10S
    };
  }
  
  // Linear regression: y = mx + b
  const n = hrHistory.length;
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  
  const startTime = hrHistory[0].timestamp;
  
  for (let i = 0; i < n; i++) {
    const x = (hrHistory[i].timestamp - startTime) / 1000; // seconds
    const y = hrHistory[i].hr;
    sumX += x;
    sumY += y;
    sumXY += x * y;
    sumX2 += x * x;
  }
  
  const denominator = n * sumX2 - sumX * sumX;
  
  // Avoid division by zero
  if (Math.abs(denominator) < 0.0001) {
    return {
      slope: 0,
      direction: 'stable',
      rawSlope: 0,
      entriesUsed: n,
      windowDurationMs: hrHistory[n - 1].timestamp - startTime,
      passed: true,
      threshold: HR_SLOPE_CONFIG.MAX_SLOPE_BPM_PER_10S
    };
  }
  
  // Slope in BPM per second
  const rawSlope = (n * sumXY - sumX * sumY) / denominator;
  
  // Convert to BPM per 10 seconds (absolute value)
  const slopePer10s = Math.abs(rawSlope * 10);
  
  // Determine direction
  let direction: 'increasing' | 'decreasing' | 'stable';
  if (rawSlope > 0.05) {
    direction = 'increasing';
  } else if (rawSlope < -0.05) {
    direction = 'decreasing';
  } else {
    direction = 'stable';
  }
  
  const passed = slopePer10s < HR_SLOPE_CONFIG.MAX_SLOPE_BPM_PER_10S;
  
  console.log(`📈 [${RAW_GOVERNOR_IDS.HR_SLOPE_TRACKER}] HR slope: ${slopePer10s.toFixed(2)} bpm/10s (${direction})`, {
    rawSlope: rawSlope.toFixed(4),
    entriesUsed: n,
    windowMs: hrHistory[n - 1].timestamp - startTime,
    passed
  });
  
  return {
    slope: slopePer10s,
    direction,
    rawSlope,
    entriesUsed: n,
    windowDurationMs: hrHistory[n - 1].timestamp - startTime,
    passed,
    threshold: HR_SLOPE_CONFIG.MAX_SLOPE_BPM_PER_10S
  };
}

/**
 * Get current HR slope (convenience function).
 * Returns absolute slope in BPM per 10 seconds.
 */
export function getCurrentHRSlope(): number {
  return computeHRSlope().slope;
}

/**
 * Check if HR is stable (slope < threshold).
 */
export function isHRStable(): boolean {
  return computeHRSlope().passed;
}

/**
 * Get the current HR history for debugging.
 */
export function getHRHistory(): HRHistoryEntry[] {
  return [...hrHistory];
}

/**
 * Reset HR slope tracker state.
 */
export function resetHRSlopeState(): void {
  hrHistory = [];
  console.log(`🔄 [${RAW_GOVERNOR_IDS.HR_SLOPE_TRACKER}] State reset`);
}
