/**
 * VitalFusion AI - ROI Extraction Module
 * Extracts optimal regions (cheeks, forehead) for rPPG signal analysis
 */

export interface FacialROI {
  cheeks: { left: ROICoordinates; right: ROICoordinates };
  forehead: ROICoordinates;
  underEye?: { left: ROICoordinates; right: ROICoordinates };
}

export interface ROICoordinates {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Extract facial ROI mask from video frame
 * Focuses on cheeks, forehead, under-eye zones
 */
export function extractFacialROI(
  imageData: ImageData,
  faceBox: { x: number; y: number; width: number; height: number }
): FacialROI {
  const { x, y, width, height } = faceBox;
  
  // Define ROI regions as proportions of face bounding box
  // Expanded ROI proportions for 3000–5000 skin pixel target
  const foreheadROI: ROICoordinates = {
    x: x + width * 0.2,
    y: y + height * 0.12,
    width: width * 0.6,
    height: height * 0.25
  };
  
  const leftCheekROI: ROICoordinates = {
    x: x + width * 0.05,
    y: y + height * 0.42,
    width: width * 0.3,
    height: height * 0.35
  };
  
  const rightCheekROI: ROICoordinates = {
    x: x + width * 0.65,
    y: y + height * 0.42,
    width: width * 0.3,
    height: height * 0.35
  };
  
  const leftUnderEyeROI: ROICoordinates = {
    x: x + width * 0.2,
    y: y + height * 0.35,
    width: width * 0.2,
    height: height * 0.15
  };
  
  const rightUnderEyeROI: ROICoordinates = {
    x: x + width * 0.6,
    y: y + height * 0.35,
    width: width * 0.2,
    height: height * 0.15
  };
  
  console.log('🎯 Facial ROI Extracted:', {
    forehead: `${foreheadROI.width}x${foreheadROI.height}`,
    leftCheek: `${leftCheekROI.width}x${leftCheekROI.height}`,
    rightCheek: `${rightCheekROI.width}x${rightCheekROI.height}`
  });
  
  return {
    cheeks: {
      left: leftCheekROI,
      right: rightCheekROI
    },
    forehead: foreheadROI,
    underEye: {
      left: leftUnderEyeROI,
      right: rightUnderEyeROI
    }
  };
}

/**
 * Extract pixel data from ROI region
 */
export function extractROIPixels(
  imageData: ImageData,
  roi: ROICoordinates,
  options?: { gaussianSmoothing?: boolean; medianFilter?: boolean }
): { r: number[]; g: number[]; b: number[] } {
  const pixels = imageData.data;
  const width = imageData.width;
  const useGaussian = options?.gaussianSmoothing ?? false;
  const useMedian = options?.medianFilter ?? false;
  
  const r: number[] = [];
  const g: number[] = [];
  const b: number[] = [];
  
  for (let y = roi.y; y < roi.y + roi.height; y++) {
    for (let x = roi.x; x < roi.x + roi.width; x++) {
      const ix = Math.floor(x);
      const iy = Math.floor(y);
      
      if (useGaussian) {
        // 3x3 Gaussian kernel [1,2,1;2,4,2;1,2,1]/16
        let rSum = 0, gSum = 0, bSum = 0;
        const kernel = [
          [-1,-1,1],[-1,0,2],[-1,1,1],
          [0,-1,2],[0,0,4],[0,1,2],
          [1,-1,1],[1,0,2],[1,1,1]
        ];
        for (const [dy, dx, w] of kernel) {
          const sy = Math.max(0, Math.min(imageData.height - 1, iy + dy));
          const sx = Math.max(0, Math.min(width - 1, ix + dx));
          const idx = (sy * width + sx) * 4;
          rSum += pixels[idx] * w;
          gSum += pixels[idx + 1] * w;
          bSum += pixels[idx + 2] * w;
        }
        r.push(rSum / 16);
        g.push(gSum / 16);
        b.push(bSum / 16);
      } else {
        const idx = (iy * width + ix) * 4;
        r.push(pixels[idx]);
        g.push(pixels[idx + 1]);
        b.push(pixels[idx + 2]);
      }
    }
  }
  
  if (useMedian) {
    return {
      r: applyMedianFilter1D(r),
      g: applyMedianFilter1D(g),
      b: applyMedianFilter1D(b),
    };
  }
  
  return { r, g, b };
}

/**
 * 1D median filter with window size 3 for outlier removal
 */
function applyMedianFilter1D(values: number[], windowSize: number = 3): number[] {
  const half = Math.floor(windowSize / 2);
  const result: number[] = new Array(values.length);
  
  for (let i = 0; i < values.length; i++) {
    const window: number[] = [];
    for (let j = -half; j <= half; j++) {
      const idx = Math.max(0, Math.min(values.length - 1, i + j));
      window.push(values[idx]);
    }
    window.sort((a, b) => a - b);
    result[i] = window[Math.floor(window.length / 2)];
  }
  
  return result;
}

/**
 * Calculate average RGB values from ROI
 */
export function calculateROIAverage(
  roiPixels: { r: number[]; g: number[]; b: number[] }
): { avgR: number; avgG: number; avgB: number } {
  const count = roiPixels.r.length;
  
  const avgR = roiPixels.r.reduce((sum, val) => sum + val, 0) / count;
  const avgG = roiPixels.g.reduce((sum, val) => sum + val, 0) / count;
  const avgB = roiPixels.b.reduce((sum, val) => sum + val, 0) / count;
  
  return { avgR, avgG, avgB };
}

/**
 * Create skin segmentation mask (simple heuristic)
 * Filters out hair, shadows, specular spots
 */
export function createSkinMask(imageData: ImageData): Uint8Array {
  const pixels = imageData.data;
  const mask = new Uint8Array(pixels.length / 4);
  
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    
    // Simple skin detection heuristic
    const isSkin = 
      r > 95 && g > 40 && b > 20 &&
      r > g && r > b &&
      Math.abs(r - g) > 15 &&
      (Math.max(r, g, b) - Math.min(r, g, b)) > 15;
    
    mask[i / 4] = isSkin ? 1 : 0;
  }
  
  const skinPixelCount = mask.reduce((sum, val) => sum + val, 0);
  const totalPixels = mask.length;
  const skinRatio = skinPixelCount / totalPixels;
  
  console.log('👤 Skin Mask Created:', {
    skinPixels: skinPixelCount,
    totalPixels,
    ratio: (skinRatio * 100).toFixed(1) + '%'
  });
  
  return mask;
}

/**
 * Apply mask to ROI extraction
 */
export function applyMaskToROI(
  roiPixels: { r: number[]; g: number[]; b: number[] },
  mask: Uint8Array,
  startIndex: number
): { r: number[]; g: number[]; b: number[] } {
  const filtered = { r: [], g: [], b: [] } as { r: number[]; g: number[]; b: number[] };
  
  for (let i = 0; i < roiPixels.r.length; i++) {
    if (mask[startIndex + i] === 1) {
      filtered.r.push(roiPixels.r[i]);
      filtered.g.push(roiPixels.g[i]);
      filtered.b.push(roiPixels.b[i]);
    }
  }
  
  return filtered;
}
