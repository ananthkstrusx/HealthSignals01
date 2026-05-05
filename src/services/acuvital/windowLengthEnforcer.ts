/**
 * Window Length Enforcer
 * 
 * Enforces fixed minimum clean-signal windows per metric type.
 * If a scan's clean signal duration is shorter than required,
 * that specific metric is suppressed.
 * 
 * Without this, HRV and autonomic accuracy drift beyond target range.
 */

export type MetricType = 'hr' | 'rr' | 'hrv' | 'autonomic' | 'spo2' | 'bp' | 'temperature';

export interface WindowRequirement {
  metric: MetricType;
  minCleanWindowSeconds: number;
}

export interface WindowEnforcerResult {
  /** Per-metric availability based on window coverage */
  availability: Record<MetricType, boolean>;
  /** Effective clean window duration in seconds */
  effectiveCleanWindowSeconds: number;
  /** Which metrics were suppressed due to insufficient window */
  suppressedMetrics: MetricType[];
  /** Coverage ratio (clean / total) */
  coverageRatio: number;
}

/**
 * Minimum clean-signal window requirements per metric.
 * These are non-negotiable — variable windows degrade accuracy.
 */
const WINDOW_REQUIREMENTS: WindowRequirement[] = [
  { metric: 'hr', minCleanWindowSeconds: 30 },
  { metric: 'rr', minCleanWindowSeconds: 30 },
  { metric: 'hrv', minCleanWindowSeconds: 60 },
  { metric: 'autonomic', minCleanWindowSeconds: 60 },
  { metric: 'spo2', minCleanWindowSeconds: 15 },
  { metric: 'bp', minCleanWindowSeconds: 30 },
  { metric: 'temperature', minCleanWindowSeconds: 15 },
];

/**
 * Compute effective clean window from signal and motion data.
 * Clean samples = samples where motion is below threshold.
 */
export function computeCleanWindowDuration(
  totalSamples: number,
  samplingRate: number,
  motionScore: number
): number {
  if (totalSamples === 0 || samplingRate === 0) return 0;
  
  const totalDurationSeconds = totalSamples / samplingRate;
  
  // Motion score 0-1: proportion of signal corrupted by motion
  // Clean ratio is inverse of motion severity
  const cleanRatio = Math.max(0, 1 - motionScore);
  
  return totalDurationSeconds * cleanRatio;
}

/**
 * Enforce window length requirements and return per-metric availability.
 */
export function enforceWindowLengths(
  totalSamples: number,
  samplingRate: number,
  motionScore: number
): WindowEnforcerResult {
  const effectiveCleanWindowSeconds = computeCleanWindowDuration(
    totalSamples,
    samplingRate,
    motionScore
  );
  
  const totalDuration = totalSamples / samplingRate;
  const coverageRatio = totalDuration > 0 ? effectiveCleanWindowSeconds / totalDuration : 0;
  
  const availability: Record<MetricType, boolean> = {
    hr: false,
    rr: false,
    hrv: false,
    autonomic: false,
    spo2: false,
    bp: false,
    temperature: false,
  };
  
  const suppressedMetrics: MetricType[] = [];
  
  for (const req of WINDOW_REQUIREMENTS) {
    const meetsRequirement = effectiveCleanWindowSeconds >= req.minCleanWindowSeconds;
    availability[req.metric] = meetsRequirement;
    
    if (!meetsRequirement) {
      suppressedMetrics.push(req.metric);
    }
  }
  
  if (suppressedMetrics.length > 0) {
    console.log(`📏 Window Enforcer: ${effectiveCleanWindowSeconds.toFixed(1)}s clean window. Suppressed: ${suppressedMetrics.join(', ')}`);
  }
  
  return {
    availability,
    effectiveCleanWindowSeconds,
    suppressedMetrics,
    coverageRatio,
  };
}

export { WINDOW_REQUIREMENTS };
