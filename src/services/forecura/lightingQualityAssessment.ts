/**
 * Forecura rPPG Lighting Quality Assessment Module
 * Evaluates lighting conditions and determines optimal scan duration
 */

export interface LightingMetrics {
  luma: number; // Y channel brightness (0-255)
  histogramVariance: number; // 0-1
  flickerIndex: number; // 0-1, higher = more flicker
  shadowAsymmetry: number; // 0-1, higher = more shadows
  faceROIStability: number; // 0-1, higher = more stable
  luminanceDelta: number; // frame-to-frame change
  autoExposureDrift: number; // 0-1, higher = more drift
}

export interface SignalQualityMetrics {
  snr: number; // Signal-to-noise ratio
  motionArtifacts: number; // 0-1
  signalStrength: number; // 0-1
}

export type LightingQualityClass = 'excellent' | 'good' | 'moderate' | 'poor';

export interface LightingQualityResult {
  class: LightingQualityClass;
  score: number; // 0-1
  metrics: LightingMetrics;
  recommendedDuration: number; // seconds
  message: string;
  allowContinue: boolean;
  snr?: number;
}

export interface AdaptiveScanConfig {
  minDuration: number;
  maxDuration: number;
  biomarkerMode: boolean;
  targetSNR: number;
}

/**
 * Calculate luma (Y channel brightness) from RGB
 */
function calculateLuma(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * Calculate histogram variance from image data
 */
function calculateHistogramVariance(imageData: ImageData): number {
  const histogram = new Array(256).fill(0);
  const data = imageData.data;
  
  for (let i = 0; i < data.length; i += 4) {
    const luma = Math.round(calculateLuma(data[i], data[i + 1], data[i + 2]));
    histogram[luma]++;
  }
  
  const total = imageData.width * imageData.height;
  const mean = histogram.reduce((sum, count, value) => sum + (count * value), 0) / total;
  const variance = histogram.reduce((sum, count, value) => {
    const diff = value - mean;
    return sum + (count * diff * diff);
  }, 0) / total;
  
  return Math.min(variance / 5000, 1); // Normalize to 0-1
}

/**
 * Detect flicker in sequential frames
 */
function detectFlicker(currentLuma: number, previousLuma: number[]): number {
  if (previousLuma.length < 10) return 0;
  
  const recentFrames = previousLuma.slice(-10);
  let flickerCount = 0;
  
  for (let i = 1; i < recentFrames.length; i++) {
    const delta = Math.abs(recentFrames[i] - recentFrames[i - 1]);
    if (delta > 15) flickerCount++; // Significant brightness jump
  }
  
  return flickerCount / (recentFrames.length - 1);
}

/**
 * Calculate shadow asymmetry by comparing brightness in different face regions
 */
function calculateShadowAsymmetry(imageData: ImageData, faceRegion?: DOMRect): number {
  if (!faceRegion) return 0;
  
  const data = imageData.data;
  const width = imageData.width;
  
  // Sample left and right halves of face
  let leftBrightness = 0;
  let rightBrightness = 0;
  let leftCount = 0;
  let rightCount = 0;
  
  const centerX = faceRegion.x + faceRegion.width / 2;
  
  for (let y = Math.floor(faceRegion.y); y < Math.floor(faceRegion.y + faceRegion.height); y++) {
    for (let x = Math.floor(faceRegion.x); x < Math.floor(centerX); x++) {
      const i = (y * width + x) * 4;
      leftBrightness += calculateLuma(data[i], data[i + 1], data[i + 2]);
      leftCount++;
    }
    for (let x = Math.floor(centerX); x < Math.floor(faceRegion.x + faceRegion.width); x++) {
      const i = (y * width + x) * 4;
      rightBrightness += calculateLuma(data[i], data[i + 1], data[i + 2]);
      rightCount++;
    }
  }
  
  if (leftCount === 0 || rightCount === 0) return 0;
  
  const leftAvg = leftBrightness / leftCount;
  const rightAvg = rightBrightness / rightCount;
  const diff = Math.abs(leftAvg - rightAvg);
  
  return Math.min(diff / 100, 1); // Normalize to 0-1
}

/**
 * Assess lighting quality from video frame
 */
export function assessLightingQuality(
  videoElement: HTMLVideoElement,
  canvasElement: HTMLCanvasElement,
  previousLumaValues: number[],
  faceRegion?: DOMRect
): LightingMetrics {
  const ctx = canvasElement.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    return {
      luma: 0,
      histogramVariance: 0,
      flickerIndex: 0,
      shadowAsymmetry: 0,
      faceROIStability: 0,
      luminanceDelta: 0,
      autoExposureDrift: 0
    };
  }
  
  canvasElement.width = videoElement.videoWidth || 640;
  canvasElement.height = videoElement.videoHeight || 480;
  ctx.drawImage(videoElement, 0, 0);
  
  const imageData = ctx.getImageData(0, 0, canvasElement.width, canvasElement.height);
  const data = imageData.data;
  
  // Calculate average luma
  let totalLuma = 0;
  for (let i = 0; i < data.length; i += 4) {
    totalLuma += calculateLuma(data[i], data[i + 1], data[i + 2]);
  }
  const avgLuma = totalLuma / (data.length / 4);
  
  // Calculate metrics
  const histogramVariance = calculateHistogramVariance(imageData);
  const flickerIndex = detectFlicker(avgLuma, previousLumaValues);
  const shadowAsymmetry = calculateShadowAsymmetry(imageData, faceRegion);
  
  // Calculate luminance delta
  const luminanceDelta = previousLumaValues.length > 0
    ? Math.abs(avgLuma - previousLumaValues[previousLumaValues.length - 1])
    : 0;
  
  // Calculate auto-exposure drift (variance in recent luma values)
  let autoExposureDrift = 0;
  if (previousLumaValues.length >= 30) {
    const recent = previousLumaValues.slice(-30);
    const mean = recent.reduce((a, b) => a + b, 0) / recent.length;
    const variance = recent.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / recent.length;
    autoExposureDrift = Math.min(Math.sqrt(variance) / 50, 1); // Normalize
  }
  
  // Face ROI stability (inverse of shadow asymmetry + luminance delta)
  const faceROIStability = Math.max(0, 1 - (shadowAsymmetry + luminanceDelta / 50));
  
  return {
    luma: avgLuma,
    histogramVariance,
    flickerIndex,
    shadowAsymmetry,
    faceROIStability,
    luminanceDelta,
    autoExposureDrift
  };
}

/**
 * Calculate SNR from signal metrics
 */
export function estimateSNR(metrics: LightingMetrics, signalStrength: number = 0.7): number {
  // Wider optimal luma band: center=155, tolerance=120
  // At 675 lux (luma ~170): lumaTerm = 0.875 instead of old 0.83
  const lumaTerm = Math.max(0, 1 - Math.abs(metrics.luma - 155) / 120);
  
  const lightingScore = (
    lumaTerm * 0.3 +
    metrics.histogramVariance * 0.2 +
    (1 - metrics.flickerIndex) * 0.2 +
    (1 - metrics.shadowAsymmetry) * 0.15 +
    metrics.faceROIStability * 0.15
  );
  
  // Conservative floor of 0.45 for reasonable lighting (luma 80-220)
  const floor = (metrics.luma >= 80 && metrics.luma <= 220) ? 0.45 : 0;
  
  // Clamp appliedStrength to [0.5, 1.0] — respect actual signal quality, no forced uplift
  const appliedStrength = Math.max(0.5, Math.min(1, signalStrength));
  return Math.max(floor, Math.min(1, lightingScore * appliedStrength));
}

/**
 * Determine lighting quality class and recommended scan duration
 */
export function determineLightingQuality(
  metrics: LightingMetrics,
  snr: number,
  config: AdaptiveScanConfig
): LightingQualityResult {
  const { luma, histogramVariance, flickerIndex, shadowAsymmetry, faceROIStability, autoExposureDrift } = metrics;
  
  // 🟢 EXCELLENT/GOOD - Ideal Lighting Conditions
  if (
    luma >= 110 && luma <= 180 &&
    histogramVariance >= 0.20 &&
    shadowAsymmetry < 0.12 &&
    flickerIndex < 0.10 &&
    snr >= 0.75 &&
    autoExposureDrift <= 0.08 &&
    faceROIStability >= 0.95
  ) {
    return {
      class: 'excellent',
      score: 0.95,
      metrics,
      recommendedDuration: config.biomarkerMode ? 45 : 30,
      message: "Great lighting! This helps us finish the scan faster with high accuracy.",
      allowContinue: true,
      snr
    };
  }
  
  // 🟡 GOOD - Sub-Optimal but Acceptable
  if (
    ((luma >= 80 && luma < 110) || (luma > 180 && luma <= 215)) &&
    shadowAsymmetry < 0.12 &&
    flickerIndex < 0.15 &&
    snr >= 0.55 &&
    autoExposureDrift <= 0.15
  ) {
    return {
      class: 'good',
      score: 0.75,
      metrics,
      recommendedDuration: 60,
      message: "Lighting is okay. We may take slightly longer (~60 seconds) to maintain accuracy.",
      allowContinue: true,
      snr
    };
  }
  
  // 🟠 MODERATE - Below Optimal
  if (
    ((luma >= 70 && luma < 80) || (luma > 215 && luma <= 230)) ||
    shadowAsymmetry >= 0.12 ||
    flickerIndex >= 0.15 ||
    snr < 0.55
  ) {
    return {
      class: 'moderate',
      score: 0.55,
      metrics,
      recommendedDuration: 75,
      message: "Lighting is moderate. Consider improving illumination for better accuracy.",
      allowContinue: true,
      snr
    };
  }
  
  // 🔴 POOR - Request User Confirmation
  return {
    class: 'poor',
    score: 0.35,
    metrics,
    recommendedDuration: 90,
    message: "It's a bit dark or uneven. Adjusting lighting will speed up and improve accuracy. Would you like to fix it or continue with a longer scan?",
    allowContinue: false, // Requires user confirmation
    snr
  };
}

/**
 * Adaptive scan duration controller
 */
export class AdaptiveScanController {
  private config: AdaptiveScanConfig;
  private startTime: number = 0;
  private snrHistory: number[] = [];
  private currentDuration: number;
  private locked: boolean = false;
  
  constructor(config: AdaptiveScanConfig) {
    this.config = config;
    this.currentDuration = config.biomarkerMode ? 45 : 30;
  }
  
  start() {
    this.startTime = Date.now();
    this.snrHistory = [];
    this.locked = false;
  }
  
  updateSNR(snr: number, elapsedSeconds: number) {
    this.snrHistory.push(snr);
    
    // After 10 seconds, evaluate and potentially lock duration
    if (elapsedSeconds >= 10 && !this.locked) {
      const avgSNR = this.snrHistory.reduce((a, b) => a + b, 0) / this.snrHistory.length;
      
      if (avgSNR >= 0.75) {
        this.currentDuration = this.config.biomarkerMode ? 45 : 30;
        this.locked = true;
      } else if (avgSNR >= 0.55) {
        this.currentDuration = this.config.biomarkerMode ? 60 : 45;
      } else {
        this.currentDuration = 75; // Request lighting adjustment
      }
    }
    
    // During final third, check for SNR drops
    if (elapsedSeconds >= this.currentDuration * 0.66 && this.snrHistory.length > 10) {
      const recentSNR = this.snrHistory.slice(-10).reduce((a, b) => a + b, 0) / 10;
      const initialSNR = this.snrHistory.slice(0, 10).reduce((a, b) => a + b, 0) / 10;
      
      if (recentSNR < initialSNR * 0.88) { // >12% drop
        this.currentDuration = Math.min(this.currentDuration + 15, this.config.maxDuration);
      }
      
      if (recentSNR < 0.50) {
        return { shouldRestart: true, reason: "Signal quality collapsed" };
      }
    }
    
    return { shouldRestart: false, currentDuration: this.currentDuration };
  }
  
  getCurrentDuration(): number {
    return this.currentDuration;
  }
  
  isLocked(): boolean {
    return this.locked;
  }
}
