/**
 * Real Quality Metrics Extractor
 * Extracts VF-SQI input metrics from actual video/signal data without simulation
 */

import type { VFSQIInput } from './sqi/vfSqiEngine';

export interface VideoQualityData {
  frameBuffer?: ImageData[];
  luminanceHistory?: number[];
  faceBoxHistory?: { x: number; y: number; width: number; height: number }[];
  odSignals?: { R: number[]; G: number[]; B: number[] };
}

/**
 * Extract real VF-SQI input metrics from video/signal data
 * NO SIMULATION - returns derived values or defaults indicating no data
 */
export function extractRealVFSQIInputs(
  rppgWaveform: number[],
  qualityData?: VideoQualityData
): VFSQIInput {
  // Calculate illumination histogram from luminance history
  const illuminationHistogram = qualityData?.luminanceHistory?.length 
    ? calculateIlluminationHistogram(qualityData.luminanceHistory)
    : createDefaultHistogram();
  
  // Calculate optical flow from frame buffer
  const opticalFlowVectors = qualityData?.frameBuffer?.length && qualityData.frameBuffer.length >= 2
    ? calculateOpticalFlowFromFrames(qualityData.frameBuffer)
    : [[0, 0]]; // No motion data available
  
  // Calculate bounding box jitter from face box history
  const boundingBoxJitter = qualityData?.faceBoxHistory?.length && qualityData.faceBoxHistory.length >= 2
    ? calculateBoxJitter(qualityData.faceBoxHistory)
    : 0; // No jitter data
  
  // Calculate facial ROI stability
  const facialRoiStability = qualityData?.faceBoxHistory?.length && qualityData.faceBoxHistory.length >= 2
    ? calculateROIStability(qualityData.faceBoxHistory)
    : [[0.5, 0.5]]; // Default center
  
  // Calculate chrominance noise ratio from OD signals
  const chrominanceNoiseRatio = qualityData?.odSignals
    ? calculateChrominanceNoise(qualityData.odSignals)
    : 0.5;
  
  // Calculate micro-perfusion variance from green channel
  const microPerfusionVariance = rppgWaveform.length >= 30
    ? calculatePerfusionVariance(rppgWaveform)
    : 0;
  
  // Compression artifacts estimation (based on signal sharpness)
  const compressionArtifacts = rppgWaveform.length >= 30
    ? estimateCompressionArtifacts(rppgWaveform)
    : 0;
  
  return {
    rppgWaveform,
    facialRoiStability,
    illuminationHistogram,
    opticalFlowVectors,
    chrominanceNoiseRatio,
    microPerfusionVariance,
    boundingBoxJitter,
    compressionArtifacts
  };
}

/**
 * Calculate illumination histogram from luminance values
 */
function calculateIlluminationHistogram(luminanceHistory: number[]): number[] {
  const bins = 10;
  const histogram = new Array(bins).fill(0);
  const maxLum = 255;
  
  for (const lum of luminanceHistory) {
    const binIdx = Math.min(bins - 1, Math.floor((lum / maxLum) * bins));
    histogram[binIdx]++;
  }
  
  // Normalize
  const total = luminanceHistory.length || 1;
  return histogram.map(count => count / total * 100);
}

function createDefaultHistogram(): number[] {
  // Default histogram indicating no data collected
  return new Array(10).fill(10); // Uniform distribution
}

/**
 * Calculate optical flow magnitude from consecutive frames
 * Uses simplified Lucas-Kanade approach
 */
function calculateOpticalFlowFromFrames(frames: ImageData[]): number[][] {
  if (frames.length < 2) return [[0, 0]];
  
  const flowVectors: number[][] = [];
  
  for (let i = 1; i < frames.length; i++) {
    const prev = frames[i - 1];
    const curr = frames[i];
    const flow = calculateFrameDifference(prev, curr);
    flowVectors.push(flow);
  }
  
  // Return last few flow vectors
  return flowVectors.slice(-5);
}

function calculateFrameDifference(prev: ImageData, curr: ImageData): [number, number] {
  const { data: d1, width, height } = prev;
  const { data: d2 } = curr;
  
  let dx = 0, dy = 0;
  let count = 0;
  
  // Sample every 10th pixel for efficiency
  const step = 10;
  for (let y = step; y < height - step; y += step) {
    for (let x = step; x < width - step; x += step) {
      const i = (y * width + x) * 4;
      
      // Grayscale intensity
      const g1 = 0.299 * d1[i] + 0.587 * d1[i + 1] + 0.114 * d1[i + 2];
      const g2 = 0.299 * d2[i] + 0.587 * d2[i + 1] + 0.114 * d2[i + 2];
      
      // Calculate gradients (simplified Sobel)
      const iRight = ((y * width) + x + step) * 4;
      const iDown = (((y + step) * width) + x) * 4;
      
      if (iRight < d1.length && iDown < d1.length) {
        const gRight = 0.299 * d1[iRight] + 0.587 * d1[iRight + 1] + 0.114 * d1[iRight + 2];
        const gDown = 0.299 * d1[iDown] + 0.587 * d1[iDown + 1] + 0.114 * d1[iDown + 2];
        
        const Ix = gRight - g1;
        const Iy = gDown - g1;
        const It = g2 - g1;
        
        if (Math.abs(Ix) > 1 && Math.abs(Iy) > 1) {
          dx += -It * Ix / (Ix * Ix + 0.01);
          dy += -It * Iy / (Iy * Iy + 0.01);
          count++;
        }
      }
    }
  }
  
  return count > 0 ? [dx / count, dy / count] : [0, 0];
}

/**
 * Calculate face bounding box jitter
 */
function calculateBoxJitter(
  boxHistory: { x: number; y: number; width: number; height: number }[]
): number {
  if (boxHistory.length < 2) return 0;
  
  let totalJitter = 0;
  
  for (let i = 1; i < boxHistory.length; i++) {
    const prev = boxHistory[i - 1];
    const curr = boxHistory[i];
    
    const dx = Math.abs(curr.x - prev.x);
    const dy = Math.abs(curr.y - prev.y);
    const dw = Math.abs(curr.width - prev.width);
    const dh = Math.abs(curr.height - prev.height);
    
    totalJitter += Math.sqrt(dx * dx + dy * dy + dw * dw + dh * dh);
  }
  
  // Normalize by number of transitions and typical face size
  return totalJitter / (boxHistory.length - 1) / 100;
}

/**
 * Calculate ROI stability as coordinate pairs
 */
function calculateROIStability(
  boxHistory: { x: number; y: number; width: number; height: number }[]
): number[][] {
  return boxHistory.slice(-10).map(box => [
    box.x + box.width / 2,  // Center X
    box.y + box.height / 2  // Center Y
  ]);
}

/**
 * Calculate chrominance noise ratio from RGB signals
 */
function calculateChrominanceNoise(
  odSignals: { R: number[]; G: number[]; B: number[] }
): number {
  const { R, G, B } = odSignals;
  const len = Math.min(R.length, G.length, B.length);
  
  if (len < 10) return 0.5;
  
  // Calculate chrominance signals
  const Cr: number[] = [];
  const Cb: number[] = [];
  
  for (let i = 0; i < len; i++) {
    const y = 0.299 * R[i] + 0.587 * G[i] + 0.114 * B[i];
    Cr.push(R[i] - y);
    Cb.push(B[i] - y);
  }
  
  // Calculate variance of chrominance
  const crVar = calculateVariance(Cr);
  const cbVar = calculateVariance(Cb);
  
  // Lower variance = better (less noise)
  const noiseLevel = Math.sqrt(crVar + cbVar);
  return Math.min(1, Math.max(0, 1 - noiseLevel / 0.5));
}

/**
 * Calculate micro-perfusion variance from PPG waveform
 */
function calculatePerfusionVariance(waveform: number[]): number {
  if (waveform.length < 30) return 0;
  
  // Look at beat-to-beat amplitude variation
  const peaks: number[] = [];
  
  for (let i = 1; i < waveform.length - 1; i++) {
    if (waveform[i] > waveform[i - 1] && waveform[i] > waveform[i + 1]) {
      peaks.push(waveform[i]);
    }
  }
  
  if (peaks.length < 2) return 0;
  
  return calculateVariance(peaks);
}

/**
 * Estimate compression artifacts from signal characteristics
 */
function estimateCompressionArtifacts(waveform: number[]): number {
  if (waveform.length < 10) return 0;
  
  // Detect abrupt changes that suggest compression artifacts
  let abruptChanges = 0;
  const threshold = 0.2;
  
  for (let i = 1; i < waveform.length; i++) {
    const diff = Math.abs(waveform[i] - waveform[i - 1]);
    if (diff > threshold) {
      abruptChanges++;
    }
  }
  
  return Math.min(1, abruptChanges / waveform.length);
}

function calculateVariance(arr: number[]): number {
  if (arr.length === 0) return 0;
  const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
  return arr.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / arr.length;
}
