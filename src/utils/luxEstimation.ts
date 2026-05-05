/**
 * Lux Estimation Utility for rPPG Scans
 * Estimates ambient lighting from camera frames
 */

export interface LuxQuality {
  lux: number;
  quality: 'poor' | 'low' | 'moderate' | 'good' | 'very-good' | 'excellent' | 'too-bright';
  signalQuality: string;
  recommendation: string;
  color: string;
}

// Device-specific calibration factor (can be refined per device)
const DEFAULT_CALIBRATION_FACTOR = 4.5;

/**
 * Convert RGB frame to grayscale using standard luminance formula
 */
function rgbToGrayscale(r: number, g: number, b: number): number {
  return 0.299 * r + 0.587 * g + 0.114 * b;
}

/**
 * Calculate average brightness from video frame
 */
export function calculateFrameBrightness(
  videoElement: HTMLVideoElement,
  canvasElement: HTMLCanvasElement
): number {
  const ctx = canvasElement.getContext('2d', { willReadFrequently: true });
  if (!ctx) return 0;

  // Draw current video frame to canvas
  const width = videoElement.videoWidth || 640;
  const height = videoElement.videoHeight || 480;
  canvasElement.width = width;
  canvasElement.height = height;
  
  ctx.drawImage(videoElement, 0, 0, width, height);
  
  // Get image data
  const imageData = ctx.getImageData(0, 0, width, height);
  const pixels = imageData.data;
  
  let totalBrightness = 0;
  const pixelCount = pixels.length / 4; // RGBA format
  
  // Calculate average grayscale brightness
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    totalBrightness += rgbToGrayscale(r, g, b);
  }
  
  return totalBrightness / pixelCount;
}

/**
 * Estimate lux from average brightness
 */
export function estimateLux(
  avgBrightness: number,
  calibrationFactor: number = DEFAULT_CALIBRATION_FACTOR
): number {
  return Math.round(avgBrightness * calibrationFactor);
}

/**
 * Smooth lux readings over multiple frames
 */
export function smoothLuxReadings(readings: number[]): number {
  if (readings.length === 0) return 0;
  
  // Remove extreme outliers (top and bottom 10%)
  const sorted = [...readings].sort((a, b) => a - b);
  const trimCount = Math.floor(sorted.length * 0.1);
  const trimmed = sorted.slice(trimCount, sorted.length - trimCount);
  
  // Return average of remaining values
  const sum = trimmed.reduce((acc, val) => acc + val, 0);
  return Math.round(sum / trimmed.length);
}

/**
 * Evaluate lighting quality based on lux value
 */
export function evaluateLuxQuality(lux: number): LuxQuality {
  if (lux < 100) {
    return {
      lux,
      quality: 'poor',
      signalQuality: 'Poor',
      recommendation: 'Signal too weak - move to brighter area',
      color: 'red'
    };
  } else if (lux >= 100 && lux < 200) {
    return {
      lux,
      quality: 'low',
      signalQuality: 'Low',
      recommendation: 'Low light - may have noise, use brighter lighting',
      color: 'orange'
    };
  } else if (lux >= 200 && lux < 300) {
    return {
      lux,
      quality: 'moderate',
      signalQuality: 'Moderate',
      recommendation: 'Minimum acceptable - consider brighter lighting',
      color: 'yellow'
    };
  } else if (lux >= 300 && lux < 500) {
    return {
      lux,
      quality: 'good',
      signalQuality: 'Good',
      recommendation: 'Standard indoor lighting - suitable for scanning',
      color: 'lightgreen'
    };
  } else if (lux >= 500 && lux < 800) {
    return {
      lux,
      quality: 'very-good',
      signalQuality: 'Very Good',
      recommendation: 'Optimal indoor lighting - excellent for scanning',
      color: 'green'
    };
  } else if (lux >= 800 && lux <= 1000) {
    return {
      lux,
      quality: 'excellent',
      signalQuality: 'Excellent',
      recommendation: 'Ideal lighting conditions for high accuracy',
      color: 'darkgreen'
    };
  } else {
    return {
      lux,
      quality: 'too-bright',
      signalQuality: 'Too Bright',
      recommendation: 'Risk of reflections - reduce lighting or adjust angle',
      color: 'orange'
    };
  }
}

/**
 * Main function to measure lux from video stream
 */
export async function measureLux(
  videoElement: HTMLVideoElement,
  canvasElement: HTMLCanvasElement,
  frameCount: number = 10,
  calibrationFactor?: number
): Promise<LuxQuality> {
  const readings: number[] = [];
  
  // Take multiple frame samples
  for (let i = 0; i < frameCount; i++) {
    const brightness = calculateFrameBrightness(videoElement, canvasElement);
    const lux = estimateLux(brightness, calibrationFactor);
    readings.push(lux);
    
    // Small delay between samples
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  
  // Get smoothed lux value
  const finalLux = smoothLuxReadings(readings);
  
  // Evaluate quality
  return evaluateLuxQuality(finalLux);
}
