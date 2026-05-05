/**
 * Facial Video Signal Quality Index Calculator
 * Evaluates quality of facial video features for biomarker extraction
 */

export interface FacialMetrics {
  roiStability: number[][];
  illumination: number[];
  opticalFlow: number[][];
  cnr: number; // Chrominance Noise Ratio
  perfusionVariance: number;
  compressionIndex: number;
}

export interface FacialSQIResult {
  overall: number;
  illumination: number;
  roi_stability: number;
  texture_clarity: number;
  perfusion_contrast: number;
}

/**
 * Calculate Facial Video SQI metrics
 */
export const calculateFacialSQI = (metrics: FacialMetrics): FacialSQIResult => {
  // Illumination quality (0-100): Optimal range 40-90 lux
  const illuminationScore = calculateIlluminationScore(metrics.illumination);

  // ROI stability (0-100): Lower variance = better
  const roiStability = calculateROIStability(metrics.roiStability);

  // Texture clarity (0-100): Higher CNR = clearer
  const textureClarity = Math.min(100, metrics.cnr * 20);

  // Perfusion contrast (0-100): Higher variance = better micro-vascular visibility
  const perfusionContrast = Math.min(100, metrics.perfusionVariance * 50);

  // Compression penalty
  const compressionPenalty = metrics.compressionIndex * 10;

  // Weighted overall: Illumination 30%, ROI 25%, Texture 25%, Perfusion 20%
  const overall = Math.round(
    Math.max(0,
      illuminationScore * 0.30 +
      roiStability * 0.25 +
      textureClarity * 0.25 +
      perfusionContrast * 0.20 -
      compressionPenalty
    )
  );

  return {
    overall: Math.min(100, overall),
    illumination: illuminationScore,
    roi_stability: roiStability,
    texture_clarity: textureClarity,
    perfusion_contrast: perfusionContrast,
  };
};

/**
 * Calculate illumination quality score
 */
const calculateIlluminationScore = (histogram: number[]): number => {
  if (histogram.length === 0) return 50;

  const mean = histogram.reduce((a, b) => a + b, 0) / histogram.length;

  // Optimal illumination: 40-90 (normalized 0-255 scale)
  if (mean >= 40 && mean <= 90) {
    return 100;
  } else if (mean < 40) {
    return Math.max(0, (mean / 40) * 100);
  } else {
    return Math.max(0, 100 - ((mean - 90) / 165) * 100);
  }
};

/**
 * Calculate ROI stability from position variance
 */
const calculateROIStability = (roiData: number[][]): number => {
  if (roiData.length === 0) return 50;

  // Calculate variance of ROI positions over frames
  const variances = roiData[0].map((_, colIndex) => {
    const values = roiData.map(row => row[colIndex]);
    const mean = values.reduce((a, b) => a + b, 0) / values.length;
    const variance = values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length;
    return variance;
  });

  const avgVariance = variances.reduce((a, b) => a + b, 0) / variances.length;

  // Lower variance = higher score
  return Math.max(0, 100 - avgVariance);
};
