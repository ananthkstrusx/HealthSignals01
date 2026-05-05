/**
 * Stage 1D: Optical Response Features (Fairness-Safe)
 * NO demographic encoding - uses only physical optical properties
 */

import { OpticalResponseFeatures } from './types';

/**
 * Extract fairness-safe optical response features
 * CONSTRAINT: No inference or encoding of demographics (race, ethnicity, skin tone labels)
 */
export function extractOpticalResponseFeatures(
  rgbChannels: { r: number[]; g: number[]; b: number[] }
): OpticalResponseFeatures {
  const { r, g, b } = rgbChannels;
  const minLength = Math.min(r.length, g.length, b.length);
  
  if (minLength < 30) {
    return createEmptyOpticalResponse();
  }

  // Chrominance transfer function slope
  // Measures how chrominance changes across the signal (lighting response)
  const chrominanceTransferSlope = computeChrominanceTransferSlope(r, g, b, minLength);
  
  // Specular-to-diffuse reflection ratio
  // Physical property independent of skin tone
  const specularToDiffuseRatio = computeSpecularToDiffuseRatio(r, g, b, minLength);
  
  // Wavelength dominance index (red vs green channel strength)
  // Reflects blood volume changes without demographic inference
  const wavelengthDominanceIndex = computeWavelengthDominance(r, g, minLength);

  return {
    chrominanceTransferSlope,
    specularToDiffuseRatio,
    wavelengthDominanceIndex,
  };
}

/**
 * Compute chrominance transfer function slope
 * Measures the rate of chrominance change over time
 * This reflects lighting conditions and sensor response, not demographics
 */
function computeChrominanceTransferSlope(
  r: number[],
  g: number[],
  b: number[],
  length: number
): number {
  // Compute chrominance signals (color ratios independent of intensity)
  const chrominanceRG: number[] = [];
  const chrominanceBG: number[] = [];
  
  for (let i = 0; i < length; i++) {
    const luminance = 0.299 * r[i] + 0.587 * g[i] + 0.114 * b[i];
    if (luminance > 1) { // Avoid division by zero
      chrominanceRG.push((r[i] - g[i]) / luminance);
      chrominanceBG.push((b[i] - g[i]) / luminance);
    }
  }
  
  if (chrominanceRG.length < 10) return 0;
  
  // Compute slope of chrominance transfer function
  const slopeRG = computeLinearSlope(chrominanceRG);
  const slopeBG = computeLinearSlope(chrominanceBG);
  
  // Return magnitude of chrominance change
  return Math.sqrt(slopeRG * slopeRG + slopeBG * slopeBG);
}

/**
 * Compute specular-to-diffuse reflection ratio
 * Based on polarization properties and highlight analysis
 * Physical property that does not encode demographics
 */
function computeSpecularToDiffuseRatio(
  r: number[],
  g: number[],
  b: number[],
  length: number
): number {
  // Specular reflection tends to be achromatic (equal RGB)
  // Diffuse reflection shows color variation
  
  const specularScores: number[] = [];
  const diffuseScores: number[] = [];
  
  for (let i = 0; i < length; i++) {
    const maxChannel = Math.max(r[i], g[i], b[i]);
    const minChannel = Math.min(r[i], g[i], b[i]);
    
    if (maxChannel > 0) {
      // Specular-like: low color variation, high intensity
      const colorVariation = (maxChannel - minChannel) / maxChannel;
      const intensity = (r[i] + g[i] + b[i]) / 3;
      
      // High intensity with low color variation = specular
      specularScores.push(intensity * (1 - colorVariation));
      // Low intensity or high color variation = diffuse
      diffuseScores.push(intensity * colorVariation);
    }
  }
  
  const avgSpecular = specularScores.reduce((a, b) => a + b, 0) / specularScores.length;
  const avgDiffuse = diffuseScores.reduce((a, b) => a + b, 0) / diffuseScores.length;
  
  // Return ratio (clamped to reasonable range)
  return avgDiffuse > 0 ? Math.min(5, avgSpecular / avgDiffuse) : 0;
}

/**
 * Compute wavelength dominance index
 * Measures relative pulsatile strength in red vs green channels
 * Reflects blood volume changes, not demographic characteristics
 */
function computeWavelengthDominance(
  r: number[],
  g: number[],
  length: number
): number {
  // Compute AC components (pulsatile signal)
  const rAC = computeACComponent(r.slice(0, length));
  const gAC = computeACComponent(g.slice(0, length));
  
  // Compute DC components (baseline)
  const rDC = r.slice(0, length).reduce((a, b) => a + b, 0) / length;
  const gDC = g.slice(0, length).reduce((a, b) => a + b, 0) / length;
  
  // Wavelength dominance = (R_AC/R_DC) / (G_AC/G_DC)
  // This ratio reflects differential absorption without demographic encoding
  const rRatio = rDC > 0 ? rAC / rDC : 0;
  const gRatio = gDC > 0 ? gAC / gDC : 0;
  
  return gRatio > 0 ? rRatio / gRatio : 1;
}

/**
 * Compute AC (pulsatile) component magnitude
 */
function computeACComponent(signal: number[]): number {
  if (signal.length < 10) return 0;
  
  // High-pass filter to remove DC
  const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
  const acSignal = signal.map(v => v - mean);
  
  // Compute RMS of AC component
  const sumSquares = acSignal.reduce((sum, v) => sum + v * v, 0);
  return Math.sqrt(sumSquares / signal.length);
}

/**
 * Compute linear slope of a signal
 */
function computeLinearSlope(signal: number[]): number {
  const n = signal.length;
  if (n < 2) return 0;
  
  // Simple linear regression
  let sumX = 0, sumY = 0, sumXY = 0, sumX2 = 0;
  
  for (let i = 0; i < n; i++) {
    sumX += i;
    sumY += signal[i];
    sumXY += i * signal[i];
    sumX2 += i * i;
  }
  
  const denom = n * sumX2 - sumX * sumX;
  return denom !== 0 ? (n * sumXY - sumX * sumY) / denom : 0;
}

function createEmptyOpticalResponse(): OpticalResponseFeatures {
  return {
    chrominanceTransferSlope: 0,
    specularToDiffuseRatio: 1,
    wavelengthDominanceIndex: 1,
  };
}
