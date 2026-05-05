/**
 * VitalFusion AI - Optical and Image Enhancement Module
 * Implements dynamic exposure, white balance, denoising, and Fitzpatrick-aware normalization
 */

import { applySingleChannelNormalization } from './skinToneNormalization';

export interface OpticalMetrics {
  meanIntensity: number;
  colorTemperature: number;
  snr: number;
  lqi: number;
}

export interface EnhancementParams {
  fitzpatrickType: number; // 1-6
  enableDynamicExposure: boolean;
  enableWhiteBalance: boolean;
  enableDenoising: boolean;
  enableFitzpatrickNormalization: boolean;
}

/**
 * Calculate mean intensity from image data
 */
function calculateMeanIntensity(imageData: ImageData): number {
  const pixels = imageData.data;
  let total = 0;
  
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    // Use luminance formula
    total += 0.299 * r + 0.587 * g + 0.114 * b;
  }
  
  return total / (pixels.length / 4);
}

/**
 * Dynamic Exposure and Gain Normalization
 * Keeps facial ROI luminance in optimal 35-65% range
 */
export function applyDynamicExposure(
  imageData: ImageData,
  targetRange: { min: number; max: number } = { min: 89, max: 166 }
): ImageData {
  const meanIntensity = calculateMeanIntensity(imageData);
  
  let gain = 1.0;
  if (meanIntensity < targetRange.min) {
    gain = 1.2;
  } else if (meanIntensity > targetRange.max) {
    gain = 0.8;
  }
  
  const enhanced = new ImageData(
    new Uint8ClampedArray(imageData.data),
    imageData.width,
    imageData.height
  );
  
  for (let i = 0; i < enhanced.data.length; i += 4) {
    enhanced.data[i] = Math.min(255, enhanced.data[i] * gain);
    enhanced.data[i + 1] = Math.min(255, enhanced.data[i + 1] * gain);
    enhanced.data[i + 2] = Math.min(255, enhanced.data[i + 2] * gain);
  }
  
  console.log('🔆 Dynamic Exposure Applied:', {
    meanIntensity: meanIntensity.toFixed(1),
    gain: gain.toFixed(2),
    target: `${targetRange.min}-${targetRange.max}`
  });
  
  return enhanced;
}

/**
 * Adaptive White Balance (AWB)
 * Reduces temperature shifts from ambient lighting
 */
export function applyAdaptiveWhiteBalance(imageData: ImageData): ImageData {
  const pixels = imageData.data;
  let avgR = 0, avgG = 0, avgB = 0;
  const pixelCount = pixels.length / 4;
  
  // Calculate average RGB values
  for (let i = 0; i < pixels.length; i += 4) {
    avgR += pixels[i];
    avgG += pixels[i + 1];
    avgB += pixels[i + 2];
  }
  
  avgR /= pixelCount;
  avgG /= pixelCount;
  avgB /= pixelCount;
  
  // Calculate gray world assumption correction
  const avgGray = (avgR + avgG + avgB) / 3;
  const scaleR = avgGray / avgR;
  const scaleG = avgGray / avgG;
  const scaleB = avgGray / avgB;
  
  const balanced = new ImageData(
    new Uint8ClampedArray(imageData.data),
    imageData.width,
    imageData.height
  );
  
  for (let i = 0; i < balanced.data.length; i += 4) {
    balanced.data[i] = Math.min(255, pixels[i] * scaleR);
    balanced.data[i + 1] = Math.min(255, pixels[i + 1] * scaleG);
    balanced.data[i + 2] = Math.min(255, pixels[i + 2] * scaleB);
  }
  
  const colorTemp = estimateColorTemperature(avgR, avgG, avgB);
  
  console.log('⚖️ Adaptive White Balance Applied:', {
    avgRGB: `R:${avgR.toFixed(0)} G:${avgG.toFixed(0)} B:${avgB.toFixed(0)}`,
    scales: `R:${scaleR.toFixed(2)} G:${scaleG.toFixed(2)} B:${scaleB.toFixed(2)}`,
    colorTemp: `${colorTemp}K`
  });
  
  return balanced;
}

/**
 * Estimate color temperature from RGB values
 */
function estimateColorTemperature(r: number, g: number, b: number): number {
  const ratio = (r - b) / (g + 1);
  // Simplified mapping: warmer light = higher R, cooler = higher B
  return Math.round(5000 + ratio * 1500);
}

/**
 * Spatial Denoising - Simplified bilateral filter
 * Preserves edges while reducing noise
 */
export function applySpatialDenoising(imageData: ImageData, kernelSize: number = 3): ImageData {
  const width = imageData.width;
  const height = imageData.height;
  const pixels = imageData.data;
  const denoised = new ImageData(
    new Uint8ClampedArray(pixels),
    width,
    height
  );
  
  const radius = Math.floor(kernelSize / 2);
  const sigmaSpace = kernelSize;
  const sigmaColor = 50;
  
  for (let y = radius; y < height - radius; y++) {
    for (let x = radius; x < width - radius; x++) {
      const idx = (y * width + x) * 4;
      
      let sumR = 0, sumG = 0, sumB = 0, sumWeight = 0;
      
      for (let ky = -radius; ky <= radius; ky++) {
        for (let kx = -radius; kx <= radius; kx++) {
          const nx = x + kx;
          const ny = y + ky;
          const nidx = (ny * width + nx) * 4;
          
          // Spatial weight
          const spatialDist = kx * kx + ky * ky;
          const spatialWeight = Math.exp(-spatialDist / (2 * sigmaSpace * sigmaSpace));
          
          // Color weight
          const colorDist = 
            Math.pow(pixels[idx] - pixels[nidx], 2) +
            Math.pow(pixels[idx + 1] - pixels[nidx + 1], 2) +
            Math.pow(pixels[idx + 2] - pixels[nidx + 2], 2);
          const colorWeight = Math.exp(-colorDist / (2 * sigmaColor * sigmaColor));
          
          const weight = spatialWeight * colorWeight;
          
          sumR += pixels[nidx] * weight;
          sumG += pixels[nidx + 1] * weight;
          sumB += pixels[nidx + 2] * weight;
          sumWeight += weight;
        }
      }
      
      if (sumWeight > 0) {
        denoised.data[idx] = sumR / sumWeight;
        denoised.data[idx + 1] = sumG / sumWeight;
        denoised.data[idx + 2] = sumB / sumWeight;
      }
    }
  }
  
  console.log('🧹 Spatial Denoising Applied:', { kernelSize });
  
  return denoised;
}

/**
 * Fitzpatrick-Aware Optical Normalization
 * Uses chrominance-space skin tone normalization for melanin-robust signal extraction.
 * Falls back to simple gain if only a single-channel signal is provided.
 */
export function applyFitzpatrickNormalization(
  signalData: number[],
  fitzpatrickType: number
): number[] {
  const normalized = applySingleChannelNormalization(signalData, fitzpatrickType, 'g');

  console.log('🎨 Fitzpatrick Normalization Applied (chrominance-based):', {
    type: fitzpatrickType,
    sampleBefore: signalData.slice(0, 3).map((v: number) => v.toFixed(2)),
    sampleAfter: normalized.slice(0, 3).map((v: number) => v.toFixed(2))
  });

  return normalized;
}

/**
 * Calculate Lighting Quality Index (LQI) with enhanced metrics
 */
export function calculateEnhancedLQI(
  imageData: ImageData,
  previousFrames: ImageData[] = []
): number {
  const meanIntensity = calculateMeanIntensity(imageData);
  
  // Histogram spread score (0-1)
  const histogramSpread = calculateHistogramSpread(imageData);
  
  // Flicker score (if previous frames available)
  let flickerScore = 1.0;
  if (previousFrames.length > 0) {
    flickerScore = calculateFlickerScore(imageData, previousFrames);
  }
  
  // Optimal intensity score (0-1)
  const optimalIntensity = 127.5;
  const intensityScore = 1.0 - Math.abs(meanIntensity - optimalIntensity) / optimalIntensity;
  
  // Composite LQI
  const lqi = (
    intensityScore * 0.4 +
    histogramSpread * 0.4 +
    flickerScore * 0.2
  );
  
  console.log('💡 Enhanced LQI Calculated:', {
    lqi: lqi.toFixed(3),
    intensityScore: intensityScore.toFixed(2),
    histogramSpread: histogramSpread.toFixed(2),
    flickerScore: flickerScore.toFixed(2)
  });
  
  return lqi;
}

/**
 * Calculate histogram spread (variance indicator)
 */
function calculateHistogramSpread(imageData: ImageData): number {
  const pixels = imageData.data;
  const histogram = new Array(256).fill(0);
  
  for (let i = 0; i < pixels.length; i += 4) {
    const brightness = Math.round(
      0.299 * pixels[i] + 0.587 * pixels[i + 1] + 0.114 * pixels[i + 2]
    );
    histogram[brightness]++;
  }
  
  // Calculate variance
  const total = pixels.length / 4;
  let mean = 0;
  for (let i = 0; i < 256; i++) {
    mean += (i * histogram[i]) / total;
  }
  
  let variance = 0;
  for (let i = 0; i < 256; i++) {
    variance += Math.pow(i - mean, 2) * (histogram[i] / total);
  }
  
  // Normalize variance to 0-1 (good spread = higher score)
  const stdDev = Math.sqrt(variance);
  return Math.min(1.0, stdDev / 60);
}

/**
 * Calculate flicker score (temporal stability)
 */
function calculateFlickerScore(
  currentFrame: ImageData,
  previousFrames: ImageData[]
): number {
  const currentMean = calculateMeanIntensity(currentFrame);
  const previousMean = calculateMeanIntensity(previousFrames[previousFrames.length - 1]);
  
  const diff = Math.abs(currentMean - previousMean);
  const flickerScore = Math.max(0, 1.0 - diff / 50);
  
  return flickerScore;
}

/**
 * Full enhancement pipeline
 */
export function enhanceOpticalSignal(
  imageData: ImageData,
  params: EnhancementParams,
  previousFrames: ImageData[] = []
): { enhanced: ImageData; metrics: OpticalMetrics } {
  let enhanced = imageData;
  
  // Step 1: Dynamic exposure
  if (params.enableDynamicExposure) {
    enhanced = applyDynamicExposure(enhanced);
  }
  
  // Step 2: White balance
  if (params.enableWhiteBalance) {
    enhanced = applyAdaptiveWhiteBalance(enhanced);
  }
  
  // Step 3: Denoising
  if (params.enableDenoising) {
    enhanced = applySpatialDenoising(enhanced);
  }
  
  // Calculate metrics
  const meanIntensity = calculateMeanIntensity(enhanced);
  const lqi = calculateEnhancedLQI(enhanced, previousFrames);
  
  const metrics: OpticalMetrics = {
    meanIntensity,
    colorTemperature: 5500, // Default, can be enhanced
    snr: 20, // Placeholder, requires signal analysis
    lqi
  };
  
  console.log('✅ Full Optical Enhancement Complete:', metrics);
  
  return { enhanced, metrics };
}
