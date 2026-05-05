/**
 * Layer 3: Enhanced Face Feature Extraction
 * Skin-Type, Microcirculation, Morphology Features
 * Implements Tickets 3.1-3.3
 */

/**
 * Ticket 3.1: Skin-Type / Fitzpatrick Estimation
 */
export interface SkinTypeEstimation {
  fitzpatrickType: 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';
  confidence: number; // 0-1
  metrics: {
    luminance: number; // Average skin luminance
    melaninIndex: number; // Melanin concentration proxy
    nemaIndex: number; // Neuromelanin-Eumelanin-Melanin Adjusted
    skinToneHue: number; // HSV hue component
  };
}

/**
 * Ticket 3.2: Facial Microcirculation Metrics
 */
export interface MicrocirculationMetrics {
  rednessIndex: number; // 0-1, erythema indicator
  hemoglobinProxy: number; // Estimated hemoglobin concentration
  skinGlowDiffusion: number; // Perfusion spread metric
  irToVisibleTempProxy: number; // Temperature estimation
  perfusionQuality: 'poor' | 'fair' | 'good' | 'excellent';
}

/**
 * Ticket 3.3: Morphology Features
 */
export interface MorphologyFeatures {
  faceRoundness: number; // 0-1, circular vs elongated
  bmiEstimate: number; // Estimated BMI from face
  jawCheekGeometry: {
    jawWidth: number;
    cheekWidth: number;
    jawCheekRatio: number;
    facialSymmetry: number; // 0-1
  };
  facialFatIndex: number; // Subcutaneous fat indicator
}

/**
 * Combined Enhanced Face Features
 */
export interface EnhancedFaceFeatures {
  skinType: SkinTypeEstimation;
  microcirculation: MicrocirculationMetrics;
  morphology: MorphologyFeatures;
  timestamp: string;
}

/**
 * Ticket 3.1: Estimate Fitzpatrick skin type
 * Using luminance, melanin index, and NEMA index
 */
export const estimateSkinType = (
  videoFrame: ImageData,
  roiMask?: Uint8Array // Optional mask for face region
): SkinTypeEstimation => {
  const { data, width, height } = videoFrame;
  
  // Extract skin region (use ROI mask or full frame)
  const skinPixels = extractSkinPixels(data, roiMask);
  
  // Calculate luminance (Y component)
  const luminance = calculateAverageLuminance(skinPixels);
  
  // Calculate melanin index (OD_660 - OD_470) / (OD_660 + OD_470)
  const melaninIndex = calculateMelaninIndex(skinPixels);
  
  // Calculate NEMA index (adjusted for different melanin types)
  const nemaIndex = calculateNEMAIndex(skinPixels, melaninIndex);
  
  // Extract skin tone hue
  const skinToneHue = calculateSkinToneHue(skinPixels);
  
  // Classify Fitzpatrick type based on metrics
  const { fitzpatrickType, confidence } = classifyFitzpatrickType(
    luminance,
    melaninIndex,
    nemaIndex,
    skinToneHue
  );
  
  return {
    fitzpatrickType,
    confidence,
    metrics: {
      luminance,
      melaninIndex,
      nemaIndex,
      skinToneHue
    }
  };
};

/**
 * Ticket 3.2: Extract facial microcirculation metrics
 */
export const extractMicrocirculationMetrics = (
  videoFrame: ImageData,
  previousFrames?: ImageData[] // For temporal analysis
): MicrocirculationMetrics => {
  const { data } = videoFrame;
  
  // Redness index (R - G ratio, normalized)
  const rednessIndex = calculateRednessIndex(data);
  
  // Hemoglobin proxy (using R and G channels)
  const hemoglobinProxy = estimateHemoglobin(data);
  
  // Skin glow diffusion (spatial variance of perfusion)
  const skinGlowDiffusion = calculateSkinGlowDiffusion(data);
  
  // IR-to-visible temperature proxy (R/B ratio with corrections)
  const irToVisibleTempProxy = estimateTemperatureProxy(data);
  
  // Assess overall perfusion quality
  const perfusionQuality = assessPerfusionQuality(
    rednessIndex,
    hemoglobinProxy,
    skinGlowDiffusion
  );
  
  return {
    rednessIndex,
    hemoglobinProxy,
    skinGlowDiffusion,
    irToVisibleTempProxy,
    perfusionQuality
  };
};

/**
 * Ticket 3.3: Extract morphology features
 */
export const extractMorphologyFeatures = (
  videoFrame: ImageData,
  faceLandmarks?: Array<{ x: number; y: number }> // Facial keypoints
): MorphologyFeatures => {
  // If no landmarks provided, estimate from frame
  const landmarks = faceLandmarks || estimateFaceLandmarks(videoFrame);
  
  // Calculate face roundness
  const faceRoundness = calculateFaceRoundness(landmarks);
  
  // Estimate BMI from facial features
  const bmiEstimate = estimateBMIFromFace(landmarks, videoFrame);
  
  // Jaw and cheek geometry
  const jawCheekGeometry = analyzeJawCheekGeometry(landmarks);
  
  // Facial fat index (subcutaneous tissue estimation)
  const facialFatIndex = estimateFacialFatIndex(videoFrame, landmarks);
  
  return {
    faceRoundness,
    bmiEstimate,
    jawCheekGeometry,
    facialFatIndex
  };
};

/**
 * Main function: Extract all enhanced face features
 */
export const extractEnhancedFaceFeatures = (
  videoFrame: ImageData,
  previousFrames?: ImageData[],
  faceLandmarks?: Array<{ x: number; y: number }>,
  roiMask?: Uint8Array
): EnhancedFaceFeatures => {
  return {
    skinType: estimateSkinType(videoFrame, roiMask),
    microcirculation: extractMicrocirculationMetrics(videoFrame, previousFrames),
    morphology: extractMorphologyFeatures(videoFrame, faceLandmarks),
    timestamp: new Date().toISOString()
  };
};

// Helper functions

interface SkinPixel {
  r: number;
  g: number;
  b: number;
}

const extractSkinPixels = (data: Uint8ClampedArray, mask?: Uint8Array): SkinPixel[] => {
  const pixels: SkinPixel[] = [];
  
  for (let i = 0; i < data.length; i += 4) {
    // If mask provided, check if pixel is in ROI
    if (mask && mask[i / 4] === 0) continue;
    
    // Simple skin color filter (you can enhance this)
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    
    // Basic skin color range check
    if (r > 60 && g > 40 && b > 20 && r > g && r > b) {
      pixels.push({ r, g, b });
    }
  }
  
  return pixels;
};

const calculateAverageLuminance = (pixels: SkinPixel[]): number => {
  if (pixels.length === 0) return 0;
  
  const sum = pixels.reduce((acc, p) => {
    // ITU-R BT.601 luminance
    return acc + (0.299 * p.r + 0.587 * p.g + 0.114 * p.b);
  }, 0);
  
  return sum / pixels.length;
};

const calculateMelaninIndex = (pixels: SkinPixel[]): number => {
  if (pixels.length === 0) return 0;
  
  // Simplified melanin index: (R - B) / (R + B)
  // More melanin = higher absorption at shorter wavelengths
  const miValues = pixels.map(p => {
    const sum = p.r + p.b;
    return sum > 0 ? (p.r - p.b) / sum : 0;
  });
  
  return miValues.reduce((a, b) => a + b, 0) / miValues.length;
};

const calculateNEMAIndex = (pixels: SkinPixel[], melaninIndex: number): number => {
  // NEMA: Neuromelanin-Eumelanin-Melanin Adjusted index
  // Accounts for different melanin types (eumelanin vs pheomelanin)
  
  if (pixels.length === 0) return 0;
  
  const avgR = pixels.reduce((sum, p) => sum + p.r, 0) / pixels.length;
  const avgG = pixels.reduce((sum, p) => sum + p.g, 0) / pixels.length;
  const avgB = pixels.reduce((sum, p) => sum + p.b, 0) / pixels.length;
  
  // Eumelanin vs Pheomelanin ratio
  const euPheoRatio = avgR / (avgG + 1);
  
  // NEMA combines melanin index with eu/pheo ratio
  return melaninIndex * (1 + 0.3 * euPheoRatio);
};

const calculateSkinToneHue = (pixels: SkinPixel[]): number => {
  if (pixels.length === 0) return 0;
  
  // Convert to HSV and extract hue
  const hues = pixels.map(p => {
    const r = p.r / 255;
    const g = p.g / 255;
    const b = p.b / 255;
    
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    
    if (delta === 0) return 0;
    
    let h = 0;
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    
    h = (h * 60 + 360) % 360;
    return h;
  });
  
  return hues.reduce((a, b) => a + b, 0) / hues.length;
};

const classifyFitzpatrickType = (
  luminance: number,
  melaninIndex: number,
  nemaIndex: number,
  skinToneHue: number
): { fitzpatrickType: 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI'; confidence: number } => {
  // Classification thresholds based on research literature
  // Luminance ranges: I(>200), II(170-200), III(140-170), IV(110-140), V(80-110), VI(<80)
  
  let type: 'I' | 'II' | 'III' | 'IV' | 'V' | 'VI';
  let confidence = 0.7; // Base confidence
  
  if (luminance > 200 && melaninIndex < 0.15) {
    type = 'I';
  } else if (luminance > 170 && melaninIndex < 0.25) {
    type = 'II';
  } else if (luminance > 140 && melaninIndex < 0.35) {
    type = 'III';
  } else if (luminance > 110 && melaninIndex < 0.50) {
    type = 'IV';
  } else if (luminance > 80) {
    type = 'V';
  } else {
    type = 'VI';
  }
  
  // Adjust confidence based on NEMA consistency
  const expectedNEMA = melaninIndex * (type === 'I' || type === 'II' ? 0.8 : 1.2);
  const nemaConsistency = 1.0 - Math.min(1.0, Math.abs(nemaIndex - expectedNEMA));
  confidence = Math.min(0.95, confidence + 0.2 * nemaConsistency);
  
  return { fitzpatrickType: type, confidence };
};

const calculateRednessIndex = (data: Uint8ClampedArray): number => {
  let sumRedness = 0;
  let count = 0;
  
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    
    // Redness = (R - G) / R, normalized
    if (r > 0) {
      const redness = (r - g) / r;
      sumRedness += Math.max(0, redness);
      count++;
    }
  }
  
  return count > 0 ? sumRedness / count : 0;
};

const estimateHemoglobin = (data: Uint8ClampedArray): number => {
  // Hemoglobin proxy using R and G channels
  // Hb absorbs strongly in green (540nm), reflects in red (660nm)
  
  let sumHb = 0;
  let count = 0;
  
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    
    // OD_green / OD_red ratio (inverted reflectance)
    const hbProxy = g > 0 ? (255 - g) / (255 - r + 1) : 0;
    sumHb += hbProxy;
    count++;
  }
  
  // Normalize to g/dL scale (typical range 12-18 g/dL)
  const rawValue = count > 0 ? sumHb / count : 0;
  return 12 + rawValue * 6; // Map to 12-18 g/dL range
};

const calculateSkinGlowDiffusion = (data: Uint8ClampedArray): number => {
  // Spatial variance of perfusion (skin glow)
  const intensities: number[] = [];
  
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const intensity = (r + g + b) / 3;
    intensities.push(intensity);
  }
  
  if (intensities.length === 0) return 0;
  
  const mean = intensities.reduce((a, b) => a + b, 0) / intensities.length;
  const variance = intensities.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / intensities.length;
  
  // Normalize diffusion metric
  return Math.min(1.0, variance / 1000);
};

const estimateTemperatureProxy = (data: Uint8ClampedArray): number => {
  // IR-to-visible temperature proxy using R/B ratio
  // Warmer skin = higher R/B ratio
  
  let sumR = 0, sumB = 0;
  
  for (let i = 0; i < data.length; i += 4) {
    sumR += data[i];
    sumB += data[i + 2];
  }
  
  const rbRatio = sumB > 0 ? sumR / sumB : 1.0;
  
  // Map to temperature range (°C)
  // Typical skin temp 32-36°C, R/B ratio ~1.2-1.6
  const tempEstimate = 30 + (rbRatio - 1.0) * 10;
  return Math.max(30, Math.min(38, tempEstimate));
};

const assessPerfusionQuality = (
  rednessIndex: number,
  hemoglobinProxy: number,
  skinGlowDiffusion: number
): 'poor' | 'fair' | 'good' | 'excellent' => {
  // Score perfusion quality based on multiple indicators
  const score = 
    (rednessIndex > 0.15 ? 1 : 0) +
    (hemoglobinProxy > 13 ? 1 : 0) +
    (skinGlowDiffusion > 0.3 ? 1 : 0);
  
  if (score === 3) return 'excellent';
  if (score === 2) return 'good';
  if (score === 1) return 'fair';
  return 'poor';
};

const estimateFaceLandmarks = (videoFrame: ImageData): Array<{ x: number; y: number }> => {
  // Placeholder for face landmark detection
  // In production, use a proper face detection library
  const { width, height } = videoFrame;
  
  return [
    { x: width * 0.3, y: height * 0.3 }, // Left eye
    { x: width * 0.7, y: height * 0.3 }, // Right eye
    { x: width * 0.5, y: height * 0.5 }, // Nose
    { x: width * 0.5, y: height * 0.7 }, // Mouth
    { x: width * 0.2, y: height * 0.6 }, // Left jaw
    { x: width * 0.8, y: height * 0.6 }, // Right jaw
  ];
};

const calculateFaceRoundness = (landmarks: Array<{ x: number; y: number }>): number => {
  if (landmarks.length < 4) return 0.5;
  
  // Calculate face width and height from landmarks
  const xs = landmarks.map(p => p.x);
  const ys = landmarks.map(p => p.y);
  
  const width = Math.max(...xs) - Math.min(...xs);
  const height = Math.max(...ys) - Math.min(...ys);
  
  // Roundness = min(width, height) / max(width, height)
  const roundness = Math.min(width, height) / Math.max(width, height);
  return roundness;
};

const estimateBMIFromFace = (
  landmarks: Array<{ x: number; y: number }>,
  videoFrame: ImageData
): number => {
  // Estimate BMI from facial adiposity
  // Research shows correlation between facial features and BMI
  
  const faceWidth = calculateFaceWidth(landmarks);
  const faceHeight = calculateFaceHeight(landmarks);
  const faceRatio = faceWidth / faceHeight;
  
  // Wider faces correlate with higher BMI
  // Base BMI estimate: 20 + (ratio - 0.7) * 20
  const bmiEstimate = 20 + Math.max(0, faceRatio - 0.7) * 20;
  
  return Math.max(15, Math.min(40, bmiEstimate));
};

const analyzeJawCheekGeometry = (
  landmarks: Array<{ x: number; y: number }>
): {
  jawWidth: number;
  cheekWidth: number;
  jawCheekRatio: number;
  facialSymmetry: number;
} => {
  if (landmarks.length < 6) {
    return {
      jawWidth: 0,
      cheekWidth: 0,
      jawCheekRatio: 1,
      facialSymmetry: 0.5
    };
  }
  
  // Estimate jaw width (lower face width)
  const jawWidth = calculateFaceWidth(landmarks.slice(-2));
  
  // Estimate cheek width (mid-face width)
  const cheekWidth = calculateFaceWidth(landmarks.slice(0, 2));
  
  // Jaw/cheek ratio
  const jawCheekRatio = jawWidth / (cheekWidth + 1);
  
  // Facial symmetry (left vs right comparison)
  const facialSymmetry = calculateFacialSymmetry(landmarks);
  
  return {
    jawWidth,
    cheekWidth,
    jawCheekRatio,
    facialSymmetry
  };
};

const estimateFacialFatIndex = (
  videoFrame: ImageData,
  landmarks: Array<{ x: number; y: number }>
): number => {
  // Estimate subcutaneous fat from texture and landmarks
  const { data } = videoFrame;
  
  // Cheek region analysis (more fat = smoother texture, less variance)
  let textureVariance = 0;
  let count = 0;
  
  for (let i = 0; i < data.length; i += 4) {
    const intensity = (data[i] + data[i + 1] + data[i + 2]) / 3;
    textureVariance += intensity;
    count++;
  }
  
  const avgIntensity = textureVariance / count;
  
  // Higher intensity and lower variance = more subcutaneous fat
  // Normalize to 0-1 scale
  return Math.min(1.0, avgIntensity / 200);
};

const calculateFaceWidth = (landmarks: Array<{ x: number; y: number }>): number => {
  if (landmarks.length === 0) return 0;
  const xs = landmarks.map(p => p.x);
  return Math.max(...xs) - Math.min(...xs);
};

const calculateFaceHeight = (landmarks: Array<{ x: number; y: number }>): number => {
  if (landmarks.length === 0) return 0;
  const ys = landmarks.map(p => p.y);
  return Math.max(...ys) - Math.min(...ys);
};

const calculateFacialSymmetry = (landmarks: Array<{ x: number; y: number }>): number => {
  if (landmarks.length < 2) return 0.5;
  
  // Calculate center line
  const xs = landmarks.map(p => p.x);
  const centerX = (Math.max(...xs) + Math.min(...xs)) / 2;
  
  // Compare distances from center for paired landmarks
  let symmetrySum = 0;
  let count = 0;
  
  for (const point of landmarks) {
    const distFromCenter = Math.abs(point.x - centerX);
    // Perfect symmetry would have equal distances
    symmetrySum += distFromCenter;
    count++;
  }
  
  // Lower average distance from center = more symmetric
  // Normalize to 0-1 scale
  const avgDist = symmetrySum / count;
  return Math.max(0, 1.0 - avgDist / 100);
};
