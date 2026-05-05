/**
 * Forecura ZROAP™ - Clothing Segmentation & Bulkiness Detection
 * Goal: Detect clothing and flag bulkiness to down-weight measurement confidence
 * Acceptance: Segmentation model integrated, output boolean + bulkiness score, 
 *             UI shows "clothing may affect accuracy" if flagged
 */

import { PoseKeypoints, KeyPoint } from '@/types/anthropometry';

export interface ClothingSegmentationResult {
  isClothingDetected: boolean;
  bulkinessScore: number;          // 0-1, higher = more bulky clothing
  bulkinessFlag: boolean;          // True if bulkiness significantly affects accuracy
  confidenceAdjustment: number;    // Multiplier to apply to confidence (0.5-1.0)
  segmentationDetails: {
    upperBodyCoverage: number;     // 0-1 coverage ratio
    lowerBodyCoverage: number;
    estimatedLayers: number;       // Estimated clothing layers (1-3)
    colorVariance: number;         // Color uniformity indicator
    textureComplexity: number;     // 0-1 texture analysis
    silhouetteExpansion: number;   // How much clothing expands silhouette
  };
  clothingType: ClothingType;
  recommendations: string[];
}

export type ClothingType = 
  | 'form_fitting'      // Minimal impact
  | 'casual'            // Low impact  
  | 'layered'           // Medium impact
  | 'bulky_outerwear'   // High impact
  | 'loose_flowing'     // High impact
  | 'unknown';

// Bulkiness thresholds for different clothing types
const CLOTHING_BULKINESS_MAP: Record<ClothingType, number> = {
  'form_fitting': 0.1,
  'casual': 0.25,
  'layered': 0.5,
  'bulky_outerwear': 0.8,
  'loose_flowing': 0.7,
  'unknown': 0.4
};

// Confidence adjustment based on bulkiness
const CONFIDENCE_ADJUSTMENT_CURVE = (bulkiness: number): number => {
  // Non-linear curve: low bulkiness has minimal impact, high bulkiness has significant impact
  return Math.max(0.5, 1 - Math.pow(bulkiness, 1.5) * 0.5);
};

/**
 * Analyze clothing from image data and pose keypoints
 * Uses color analysis, texture detection, and silhouette analysis
 */
export const analyzeClothing = (
  imageData: ImageData,
  keypoints: PoseKeypoints,
  imageWidth: number,
  imageHeight: number
): ClothingSegmentationResult => {
  try {
    // Extract body region for analysis
    const bodyRegion = extractBodyRegion(imageData, keypoints, imageWidth, imageHeight);
    
    // Analyze color variance in body region
    const colorAnalysis = analyzeColorVariance(bodyRegion);
    
    // Analyze texture complexity
    const textureAnalysis = analyzeTextureComplexity(bodyRegion);
    
    // Analyze silhouette expansion
    const silhouetteAnalysis = analyzeSilhouetteExpansion(keypoints);
    
    // Calculate coverage ratios
    const coverage = calculateCoverageRatios(keypoints);
    
    // Determine clothing type based on analysis
    const clothingType = classifyClothingType(
      colorAnalysis.variance,
      textureAnalysis.complexity,
      silhouetteAnalysis.expansion,
      coverage
    );
    
    // Calculate bulkiness score
    const bulkinessScore = calculateBulkinessScore(
      clothingType,
      silhouetteAnalysis.expansion,
      textureAnalysis.complexity,
      colorAnalysis.uniformity
    );
    
    // Determine if bulkiness flag should be raised
    const bulkinessFlag = bulkinessScore > 0.4;
    
    // Calculate confidence adjustment
    const confidenceAdjustment = CONFIDENCE_ADJUSTMENT_CURVE(bulkinessScore);
    
    // Generate recommendations
    const recommendations = generateRecommendations(clothingType, bulkinessScore);
    
    return {
      isClothingDetected: true,
      bulkinessScore: Math.round(bulkinessScore * 100) / 100,
      bulkinessFlag,
      confidenceAdjustment: Math.round(confidenceAdjustment * 100) / 100,
      segmentationDetails: {
        upperBodyCoverage: coverage.upper,
        lowerBodyCoverage: coverage.lower,
        estimatedLayers: estimateLayers(colorAnalysis, textureAnalysis),
        colorVariance: colorAnalysis.variance,
        textureComplexity: textureAnalysis.complexity,
        silhouetteExpansion: silhouetteAnalysis.expansion
      },
      clothingType,
      recommendations
    };
  } catch (error) {
    console.error('Clothing segmentation failed:', error);
    return createFallbackResult();
  }
};

/**
 * Extract body region pixels from image data
 */
const extractBodyRegion = (
  imageData: ImageData,
  keypoints: PoseKeypoints,
  imageWidth: number,
  imageHeight: number
): { pixels: Uint8ClampedArray; width: number; height: number } => {
  // Calculate bounding box from keypoints
  const allPoints = Object.values(keypoints);
  const minX = Math.max(0, Math.min(...allPoints.map(p => p.x)) * imageWidth - 20);
  const maxX = Math.min(imageWidth, Math.max(...allPoints.map(p => p.x)) * imageWidth + 20);
  const minY = Math.max(0, Math.min(...allPoints.map(p => p.y)) * imageHeight - 20);
  const maxY = Math.min(imageHeight, Math.max(...allPoints.map(p => p.y)) * imageHeight + 20);
  
  const regionWidth = Math.floor(maxX - minX);
  const regionHeight = Math.floor(maxY - minY);
  
  // Extract pixels (simplified - in production use proper region extraction)
  const regionPixels = new Uint8ClampedArray(regionWidth * regionHeight * 4);
  
  for (let y = 0; y < regionHeight; y++) {
    for (let x = 0; x < regionWidth; x++) {
      const srcIdx = ((Math.floor(minY) + y) * imageWidth + (Math.floor(minX) + x)) * 4;
      const dstIdx = (y * regionWidth + x) * 4;
      regionPixels[dstIdx] = imageData.data[srcIdx] || 0;
      regionPixels[dstIdx + 1] = imageData.data[srcIdx + 1] || 0;
      regionPixels[dstIdx + 2] = imageData.data[srcIdx + 2] || 0;
      regionPixels[dstIdx + 3] = imageData.data[srcIdx + 3] || 255;
    }
  }
  
  return { pixels: regionPixels, width: regionWidth, height: regionHeight };
};

/**
 * Analyze color variance in body region
 */
const analyzeColorVariance = (
  region: { pixels: Uint8ClampedArray; width: number; height: number }
): { variance: number; uniformity: number; dominantColor: [number, number, number] } => {
  const pixelCount = region.width * region.height;
  if (pixelCount === 0) return { variance: 0.5, uniformity: 0.5, dominantColor: [128, 128, 128] };
  
  let sumR = 0, sumG = 0, sumB = 0;
  
  // Calculate mean colors
  for (let i = 0; i < region.pixels.length; i += 4) {
    sumR += region.pixels[i];
    sumG += region.pixels[i + 1];
    sumB += region.pixels[i + 2];
  }
  
  const meanR = sumR / pixelCount;
  const meanG = sumG / pixelCount;
  const meanB = sumB / pixelCount;
  
  // Calculate variance
  let varianceSum = 0;
  for (let i = 0; i < region.pixels.length; i += 4) {
    varianceSum += Math.pow(region.pixels[i] - meanR, 2);
    varianceSum += Math.pow(region.pixels[i + 1] - meanG, 2);
    varianceSum += Math.pow(region.pixels[i + 2] - meanB, 2);
  }
  
  const variance = Math.sqrt(varianceSum / (pixelCount * 3)) / 255;
  const uniformity = 1 - Math.min(1, variance * 2);
  
  return {
    variance: Math.min(1, variance),
    uniformity,
    dominantColor: [Math.round(meanR), Math.round(meanG), Math.round(meanB)]
  };
};

/**
 * Analyze texture complexity using gradient analysis
 */
const analyzeTextureComplexity = (
  region: { pixels: Uint8ClampedArray; width: number; height: number }
): { complexity: number; edgeDensity: number } => {
  if (region.width < 4 || region.height < 4) {
    return { complexity: 0.3, edgeDensity: 0.3 };
  }
  
  let edgeCount = 0;
  const threshold = 30;
  
  // Simple Sobel edge detection
  for (let y = 1; y < region.height - 1; y++) {
    for (let x = 1; x < region.width - 1; x++) {
      const idx = (y * region.width + x) * 4;
      const leftIdx = idx - 4;
      const rightIdx = idx + 4;
      
      const grayCenter = (region.pixels[idx] + region.pixels[idx + 1] + region.pixels[idx + 2]) / 3;
      const grayLeft = (region.pixels[leftIdx] + region.pixels[leftIdx + 1] + region.pixels[leftIdx + 2]) / 3;
      const grayRight = (region.pixels[rightIdx] + region.pixels[rightIdx + 1] + region.pixels[rightIdx + 2]) / 3;
      
      const gradient = Math.abs(grayRight - grayLeft);
      if (gradient > threshold) {
        edgeCount++;
      }
    }
  }
  
  const edgeDensity = edgeCount / (region.width * region.height);
  const complexity = Math.min(1, edgeDensity * 10);
  
  return { complexity, edgeDensity };
};

/**
 * Analyze silhouette expansion based on keypoint positions
 */
const analyzeSilhouetteExpansion = (
  keypoints: PoseKeypoints
): { expansion: number; symmetry: number } => {
  // Calculate expected vs observed body proportions
  const shoulderWidth = Math.abs(keypoints.rightShoulder.x - keypoints.leftShoulder.x);
  const hipWidth = Math.abs(keypoints.rightHip.x - keypoints.leftHip.x);
  
  // Expected ratio (shoulders ~1.1-1.3x hip width)
  const expectedRatio = 1.2;
  const observedRatio = shoulderWidth / (hipWidth + 0.001);
  
  // Expansion indicates bulky clothing if ratio is higher than expected
  const expansion = Math.min(1, Math.max(0, (observedRatio - expectedRatio) / 0.5));
  
  // Check symmetry
  const leftArmLength = calculateDistance(keypoints.leftShoulder, keypoints.leftWrist);
  const rightArmLength = calculateDistance(keypoints.rightShoulder, keypoints.rightWrist);
  const symmetry = 1 - Math.min(1, Math.abs(leftArmLength - rightArmLength) * 5);
  
  return { expansion, symmetry };
};

/**
 * Calculate coverage ratios for upper and lower body
 */
const calculateCoverageRatios = (
  keypoints: PoseKeypoints
): { upper: number; lower: number } => {
  // Simplified coverage estimation based on keypoint confidence
  const upperConfidence = (
    keypoints.leftShoulder.confidence +
    keypoints.rightShoulder.confidence +
    keypoints.leftElbow.confidence +
    keypoints.rightElbow.confidence
  ) / 4;
  
  const lowerConfidence = (
    keypoints.leftHip.confidence +
    keypoints.rightHip.confidence +
    keypoints.leftKnee.confidence +
    keypoints.rightKnee.confidence
  ) / 4;
  
  return {
    upper: upperConfidence,
    lower: lowerConfidence
  };
};

/**
 * Classify clothing type based on analysis
 */
const classifyClothingType = (
  colorVariance: number,
  textureComplexity: number,
  silhouetteExpansion: number,
  coverage: { upper: number; lower: number }
): ClothingType => {
  // High expansion + high texture = bulky outerwear
  if (silhouetteExpansion > 0.6 && textureComplexity > 0.5) {
    return 'bulky_outerwear';
  }
  
  // High variance + high expansion = loose flowing
  if (colorVariance > 0.5 && silhouetteExpansion > 0.4) {
    return 'loose_flowing';
  }
  
  // Medium complexity + medium expansion = layered
  if (textureComplexity > 0.3 && silhouetteExpansion > 0.2) {
    return 'layered';
  }
  
  // Low variance + low expansion = form fitting
  if (colorVariance < 0.3 && silhouetteExpansion < 0.2) {
    return 'form_fitting';
  }
  
  // Default to casual
  return 'casual';
};

/**
 * Calculate overall bulkiness score
 */
const calculateBulkinessScore = (
  clothingType: ClothingType,
  silhouetteExpansion: number,
  textureComplexity: number,
  colorUniformity: number
): number => {
  const baseScore = CLOTHING_BULKINESS_MAP[clothingType];
  
  // Adjust based on measurements
  const expansionFactor = silhouetteExpansion * 0.3;
  const textureFactor = textureComplexity * 0.2;
  const uniformityFactor = (1 - colorUniformity) * 0.1;
  
  return Math.min(1, baseScore + expansionFactor + textureFactor + uniformityFactor);
};

/**
 * Estimate number of clothing layers
 */
const estimateLayers = (
  colorAnalysis: { variance: number; uniformity: number },
  textureAnalysis: { complexity: number }
): number => {
  const score = colorAnalysis.variance * 0.5 + textureAnalysis.complexity * 0.5;
  if (score < 0.2) return 1;
  if (score < 0.4) return 2;
  return 3;
};

/**
 * Generate recommendations based on clothing analysis
 */
const generateRecommendations = (
  clothingType: ClothingType,
  bulkinessScore: number
): string[] => {
  const recommendations: string[] = [];
  
  if (bulkinessScore > 0.6) {
    recommendations.push('Consider wearing form-fitting clothing for more accurate measurements');
    recommendations.push('Bulky clothing may add 2-5 kg to weight estimation');
  } else if (bulkinessScore > 0.4) {
    recommendations.push('Clothing may slightly affect measurement accuracy');
  }
  
  if (clothingType === 'bulky_outerwear') {
    recommendations.push('Remove jacket or coat for best results');
  } else if (clothingType === 'loose_flowing') {
    recommendations.push('Loose clothing may affect silhouette detection');
  }
  
  if (recommendations.length === 0) {
    recommendations.push('Clothing appears suitable for accurate measurement');
  }
  
  return recommendations;
};

/**
 * Calculate distance between two keypoints
 */
const calculateDistance = (p1: KeyPoint, p2: KeyPoint): number => {
  return Math.sqrt(Math.pow(p2.x - p1.x, 2) + Math.pow(p2.y - p1.y, 2));
};

/**
 * Create fallback result when analysis fails
 */
const createFallbackResult = (): ClothingSegmentationResult => ({
  isClothingDetected: false,
  bulkinessScore: 0.3,
  bulkinessFlag: false,
  confidenceAdjustment: 0.85,
  segmentationDetails: {
    upperBodyCoverage: 0.5,
    lowerBodyCoverage: 0.5,
    estimatedLayers: 1,
    colorVariance: 0.3,
    textureComplexity: 0.3,
    silhouetteExpansion: 0.2
  },
  clothingType: 'unknown',
  recommendations: ['Unable to analyze clothing - using default adjustments']
});

/**
 * Get UI message for clothing warning
 */
export const getClothingWarningMessage = (result: ClothingSegmentationResult): string | null => {
  if (!result.bulkinessFlag) return null;
  
  if (result.bulkinessScore > 0.6) {
    return 'Bulky clothing detected - measurements may be less accurate. Consider removing outer layers.';
  }
  
  return 'Clothing may affect accuracy - form-fitting attire recommended for best results.';
};
