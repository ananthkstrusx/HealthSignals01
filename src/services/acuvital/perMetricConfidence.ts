/**
 * Per-Metric Confidence Propagation
 * 
 * Attaches a standardized confidence score to every pipeline output.
 * PhysioTrace must weight by confidence, not average.
 * 
 * Confidence formula:
 * conf = 0.35*sqi + 0.25*psnr + 0.25*windowCoverage + 0.15*(1-motionPenalty)
 */

export type VitalMetricType = 'hr' | 'hrv' | 'rr' | 'spo2' | 'bp' | 'autonomic' | 'temperature';

export interface MetricConfidenceFactors {
  /** SQI score (0-1) */
  sqi: number;
  /** PSNR ratio (0-1) */
  psnr: number;
  /** Window coverage ratio (0-1): clean window / required window */
  windowCoverage: number;
  /** Motion penalty (0-1): higher = worse */
  motionPenalty: number;
}

export interface MetricConfidence {
  /** Metric identifier */
  metric: VitalMetricType;
  /** Computed confidence (0-1) */
  confidence: number;
  /** Individual factor contributions */
  factors: MetricConfidenceFactors;
  /** Whether this metric meets minimum confidence for display */
  displayEligible: boolean;
}

// Weights for confidence formula
const WEIGHTS = {
  sqi: 0.35,
  psnr: 0.25,
  windowCoverage: 0.25,
  motionPenalty: 0.15,
} as const;

// Minimum confidence for metric to be displayed
const MIN_DISPLAY_CONFIDENCE = 0.40;

/**
 * Compute confidence for a single metric.
 */
export function computeMetricConfidence(
  metric: VitalMetricType,
  factors: MetricConfidenceFactors
): MetricConfidence {
  const confidence = Math.max(0, Math.min(1,
    WEIGHTS.sqi * factors.sqi +
    WEIGHTS.psnr * factors.psnr +
    WEIGHTS.windowCoverage * factors.windowCoverage +
    WEIGHTS.motionPenalty * (1 - factors.motionPenalty)
  ));

  return {
    metric,
    confidence,
    factors,
    displayEligible: confidence >= MIN_DISPLAY_CONFIDENCE,
  };
}

/**
 * Compute confidence for all vital metrics in a single pipeline pass.
 */
export function computeAllMetricConfidences(
  sqi: number,
  psnr: number,
  motionScore: number,
  windowAvailability: Record<VitalMetricType, boolean>,
  effectiveCleanWindow: number,
  requiredWindows: Record<VitalMetricType, number>
): Record<VitalMetricType, MetricConfidence> {
  const metrics: VitalMetricType[] = ['hr', 'hrv', 'rr', 'spo2', 'bp', 'autonomic', 'temperature'];
  const result = {} as Record<VitalMetricType, MetricConfidence>;

  for (const metric of metrics) {
    const required = requiredWindows[metric] || 30;
    const windowCoverage = windowAvailability[metric]
      ? Math.min(1, effectiveCleanWindow / required)
      : 0;

    result[metric] = computeMetricConfidence(metric, {
      sqi,
      psnr,
      windowCoverage,
      motionPenalty: motionScore,
    });
  }

  return result;
}

/** Default required windows for confidence calculation */
export const DEFAULT_REQUIRED_WINDOWS: Record<VitalMetricType, number> = {
  hr: 30,
  rr: 30,
  hrv: 60,
  autonomic: 60,
  spo2: 15,
  bp: 30,
  temperature: 15,
};
