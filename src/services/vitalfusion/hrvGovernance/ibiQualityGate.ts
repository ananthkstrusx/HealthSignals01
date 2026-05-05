/**
 * B3: IBI Quality Gate (Noise Rejection)
 * id: spectrasense.hrv.ibi_quality_gate
 * role: system
 * stage: pre_estimation
 * applies_to: [HRV]
 * 
 * Rule:
 *   require:
 *     - ibi_outlier_fraction <= 0.15
 *     - ibi_cv <= 0.25
 * 
 * on_violation:
 *   - suppress_hrv
 * 
 * log_reason: hrv_ibi_quality_failed
 */

export interface IBIQualityGateResult {
  passed: boolean;
  totalIntervals: number;
  outlierCount: number;
  outlierFraction: number;
  ibiMean: number;
  ibiStdDev: number;
  ibiCv: number;
  reason: string;
  logReason: string;
}

export const IBI_QUALITY_THRESHOLDS = {
  // Maximum allowed fraction of outlier IBIs
  MAX_OUTLIER_FRACTION: 0.15,
  // Maximum coefficient of variation (std/mean)
  MAX_IBI_CV: 0.25,
  // Outlier detection: IBI deviating more than this fraction from median
  OUTLIER_DEVIATION_THRESHOLD: 0.25
};

/**
 * Validate IBI (Inter-Beat Interval) quality for HRV analysis
 * 
 * HRV metrics are highly sensitive to noise and artifacts.
 * This gate ensures only high-quality IBI sequences are used.
 */
export function validateIBIQuality(
  ibiIntervalsMs: number[]
): IBIQualityGateResult {
  // Need at least 2 IBIs to compute statistics
  if (ibiIntervalsMs.length < 2) {
    return {
      passed: false,
      totalIntervals: ibiIntervalsMs.length,
      outlierCount: 0,
      outlierFraction: 0,
      ibiMean: 0,
      ibiStdDev: 0,
      ibiCv: 1.0,
      reason: 'insufficient_ibis_for_quality_check',
      logReason: 'hrv_ibi_quality_failed'
    };
  }

  // Calculate median for outlier detection
  const sortedIbis = [...ibiIntervalsMs].sort((a, b) => a - b);
  const medianIbi = sortedIbis[Math.floor(sortedIbis.length / 2)];

  // Count outliers (IBIs deviating > 25% from median)
  let outlierCount = 0;
  for (const ibi of ibiIntervalsMs) {
    const deviation = Math.abs(ibi - medianIbi) / medianIbi;
    if (deviation > IBI_QUALITY_THRESHOLDS.OUTLIER_DEVIATION_THRESHOLD) {
      outlierCount++;
    }
  }

  const totalIntervals = ibiIntervalsMs.length;
  const outlierFraction = outlierCount / totalIntervals;

  // Calculate mean and standard deviation
  const ibiMean = ibiIntervalsMs.reduce((a, b) => a + b, 0) / totalIntervals;
  const variance = ibiIntervalsMs.reduce(
    (sum, ibi) => sum + Math.pow(ibi - ibiMean, 2), 
    0
  ) / totalIntervals;
  const ibiStdDev = Math.sqrt(variance);
  const ibiCv = ibiMean > 0 ? ibiStdDev / ibiMean : 1.0;

  // Check thresholds
  const outlierFractionOk = outlierFraction <= IBI_QUALITY_THRESHOLDS.MAX_OUTLIER_FRACTION;
  const cvOk = ibiCv <= IBI_QUALITY_THRESHOLDS.MAX_IBI_CV;

  const passed = outlierFractionOk && cvOk;

  let reason: string;
  if (!passed) {
    if (!outlierFractionOk) {
      reason = `ibi_outlier_fraction_${outlierFraction.toFixed(2)}_>_${IBI_QUALITY_THRESHOLDS.MAX_OUTLIER_FRACTION}`;
    } else {
      reason = `ibi_cv_${ibiCv.toFixed(2)}_>_${IBI_QUALITY_THRESHOLDS.MAX_IBI_CV}`;
    }
    console.log(`🚫 [B3_IBI_QUALITY] ${reason}`);
  } else {
    reason = `ibi_quality_valid_outliers_${outlierFraction.toFixed(2)}_cv_${ibiCv.toFixed(2)}`;
    console.log(`✅ [B3_IBI_QUALITY] Quality passed: outlierFraction=${outlierFraction.toFixed(2)}, CV=${ibiCv.toFixed(2)}`);
  }

  return {
    passed,
    totalIntervals,
    outlierCount,
    outlierFraction,
    ibiMean,
    ibiStdDev,
    ibiCv,
    reason,
    logReason: passed ? 'hrv_ibi_quality_passed' : 'hrv_ibi_quality_failed'
  };
}

/**
 * Filter outlier IBIs from a sequence
 * Returns cleaned IBI array suitable for HRV analysis
 */
export function filterOutlierIBIs(
  ibiIntervalsMs: number[]
): {
  cleanedIbis: number[];
  removedCount: number;
  removedIndices: number[];
} {
  if (ibiIntervalsMs.length < 3) {
    return {
      cleanedIbis: [...ibiIntervalsMs],
      removedCount: 0,
      removedIndices: []
    };
  }

  const sortedIbis = [...ibiIntervalsMs].sort((a, b) => a - b);
  const medianIbi = sortedIbis[Math.floor(sortedIbis.length / 2)];

  const cleanedIbis: number[] = [];
  const removedIndices: number[] = [];

  for (let i = 0; i < ibiIntervalsMs.length; i++) {
    const ibi = ibiIntervalsMs[i];
    const deviation = Math.abs(ibi - medianIbi) / medianIbi;
    
    if (deviation <= IBI_QUALITY_THRESHOLDS.OUTLIER_DEVIATION_THRESHOLD) {
      cleanedIbis.push(ibi);
    } else {
      removedIndices.push(i);
    }
  }

  return {
    cleanedIbis,
    removedCount: removedIndices.length,
    removedIndices
  };
}
