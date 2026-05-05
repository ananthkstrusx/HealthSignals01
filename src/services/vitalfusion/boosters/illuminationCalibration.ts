/**
 * Booster 4: Illumination Spectral Self-Calibration
 * 
 * Detects ambient lighting characteristics and light-source type.
 * Applies adaptive color-channel reweighting and correction curves.
 * Optimizes performance in low-lux and mixed-light environments.
 */

import { IlluminationProfile, BoosterResult } from './types';

// Light source spectral characteristics
const LIGHT_SOURCE_PROFILES = {
  natural: {
    colorTemp: 5500,
    correctionR: 1.0,
    correctionG: 1.0,
    correctionB: 1.0,
    qualityBonus: 0.1
  },
  incandescent: {
    colorTemp: 2700,
    correctionR: 0.85,
    correctionG: 1.0,
    correctionB: 1.15,
    qualityBonus: 0
  },
  fluorescent: {
    colorTemp: 4000,
    correctionR: 0.95,
    correctionG: 0.98,
    correctionB: 1.05,
    qualityBonus: 0.02
  },
  led: {
    colorTemp: 4500,
    correctionR: 0.92,
    correctionG: 1.0,
    correctionB: 1.08,
    qualityBonus: 0.05
  },
  mixed: {
    colorTemp: 4000,
    correctionR: 0.95,
    correctionG: 1.0,
    correctionB: 1.05,
    qualityBonus: -0.05
  }
};

// Low-lux threshold
const LOW_LUX_THRESHOLD = 50;
const OPTIMAL_LUX_RANGE = { min: 150, max: 500 };

export class IlluminationCalibrationEngine {
  private currentProfile: IlluminationProfile | null = null;

  constructor() {}

  /**
   * Estimate lux level from signal characteristics
   */
  estimateLuxLevel(
    dcValues: { R: number; G: number; B: number },
    frameMetadata?: { brightness?: number }
  ): number {
    // Combine DC values and metadata for lux estimation
    const avgDC = (dcValues.R + dcValues.G + dcValues.B) / 3;
    const estimatedLux = avgDC * 500; // Rough calibration

    if (frameMetadata?.brightness) {
      return (estimatedLux + frameMetadata.brightness) / 2;
    }

    return Math.max(10, Math.min(1000, estimatedLux));
  }

  /**
   * Detect light source type from color ratios
   */
  detectLightSource(
    meanR: number,
    meanG: number,
    meanB: number
  ): IlluminationProfile['lightSourceType'] {
    const rgRatio = meanR / (meanG || 1);
    const rbRatio = meanR / (meanB || 1);
    const gbRatio = meanG / (meanB || 1);

    // Heuristic detection based on color temperature
    if (rgRatio > 1.3 && rbRatio > 1.4) {
      return 'incandescent'; // Warm, red-heavy
    }
    
    if (gbRatio > 0.9 && gbRatio < 1.1 && rgRatio < 1.1) {
      return 'natural'; // Balanced daylight
    }
    
    if (rgRatio < 0.95 && rbRatio < 1.0) {
      return 'fluorescent'; // Cool, blue-heavy
    }
    
    if (Math.abs(rgRatio - 1.0) < 0.15 && Math.abs(rbRatio - 1.05) < 0.15) {
      return 'led'; // Slightly cool, balanced
    }

    return 'mixed';
  }

  /**
   * Calculate color temperature from RGB
   */
  estimateColorTemperature(meanR: number, meanG: number, meanB: number): number {
    // Simple color temperature estimation
    const xyzR = meanR / 255;
    const xyzB = meanB / 255;
    
    // Approximation based on RGB ratios
    const ratio = xyzR / (xyzB || 0.001);
    const colorTemp = 1000 + ratio * 3000; // Very rough approximation
    
    return Math.max(2000, Math.min(10000, colorTemp));
  }

  /**
   * Analyze illumination conditions
   */
  analyzeIllumination(
    odSignals: { R: number[]; G: number[]; B: number[] },
    frameMetadata?: { brightness?: number }
  ): IlluminationProfile {
    const R = odSignals.R || [];
    const G = odSignals.G || [];
    const B = odSignals.B || [];

    // Calculate mean values
    const meanR = R.length > 0 ? R.reduce((a, b) => a + b, 0) / R.length : 128;
    const meanG = G.length > 0 ? G.reduce((a, b) => a + b, 0) / G.length : 128;
    const meanB = B.length > 0 ? B.reduce((a, b) => a + b, 0) / B.length : 128;

    // Calculate DC values (normalized)
    const dcR = meanR / 255;
    const dcG = meanG / 255;
    const dcB = meanB / 255;

    // Estimate lux and detect source
    const luxLevel = this.estimateLuxLevel({ R: dcR, G: dcG, B: dcB }, frameMetadata);
    const lightSourceType = this.detectLightSource(meanR, meanG, meanB);
    const colorTemperature = this.estimateColorTemperature(meanR, meanG, meanB);

    // Get correction curves for detected source
    const sourceProfile = LIGHT_SOURCE_PROFILES[lightSourceType];

    // Apply low-lux compensation
    let correctionR = sourceProfile.correctionR;
    let correctionG = sourceProfile.correctionG;
    let correctionB = sourceProfile.correctionB;

    if (luxLevel < LOW_LUX_THRESHOLD) {
      // Amplify signals in low light
      const amplification = 1 + (LOW_LUX_THRESHOLD - luxLevel) / LOW_LUX_THRESHOLD * 0.3;
      correctionR *= amplification;
      correctionG *= amplification;
      correctionB *= amplification;
    }

    this.currentProfile = {
      luxLevel,
      colorTemperature,
      lightSourceType,
      correctionCurves: {
        R: correctionR,
        G: correctionG,
        B: correctionB
      }
    };

    return this.currentProfile;
  }

  /**
   * Apply illumination corrections to signals
   */
  applyCorrections(
    odSignals: { R: number[]; G: number[]; B: number[] }
  ): { R: number[]; G: number[]; B: number[] } {
    if (!this.currentProfile) {
      return odSignals;
    }

    const { correctionCurves } = this.currentProfile;

    return {
      R: odSignals.R.map(v => v * correctionCurves.R),
      G: odSignals.G.map(v => v * correctionCurves.G),
      B: odSignals.B.map(v => v * correctionCurves.B)
    };
  }

  /**
   * Apply illumination calibration booster
   */
  apply(
    biomarkers: Record<string, { value: number; confidence: number }>,
    odSignals: { R: number[]; G: number[]; B: number[] },
    frameMetadata?: { brightness?: number }
  ): BoosterResult {
    const profile = this.analyzeIllumination(odSignals, frameMetadata);
    const warnings: string[] = [];
    
    // Determine confidence modifier based on lighting conditions
    let confidenceModifier = 1.0;
    const sourceProfile = LIGHT_SOURCE_PROFILES[profile.lightSourceType];
    confidenceModifier += sourceProfile.qualityBonus;

    // Low-lux penalty
    if (profile.luxLevel < LOW_LUX_THRESHOLD) {
      confidenceModifier -= 0.15;
      warnings.push('Low light conditions detected - results may be less accurate');
    } else if (profile.luxLevel > OPTIMAL_LUX_RANGE.max) {
      confidenceModifier -= 0.05;
      warnings.push('Very bright lighting - possible overexposure');
    }

    // Mixed lighting penalty
    if (profile.lightSourceType === 'mixed') {
      confidenceModifier -= 0.05;
      warnings.push('Mixed lighting detected - calibration may be suboptimal');
    }

    const metadata: Record<string, any> = {
      luxLevel: profile.luxLevel,
      colorTemperature: profile.colorTemperature,
      lightSourceType: profile.lightSourceType,
      correctionCurves: profile.correctionCurves,
      isOptimalLighting: profile.luxLevel >= OPTIMAL_LUX_RANGE.min && 
        profile.luxLevel <= OPTIMAL_LUX_RANGE.max
    };

    return {
      success: true,
      confidenceModifier: Math.max(0.5, Math.min(1.2, confidenceModifier)),
      warnings,
      metadata
    };
  }

  /**
   * Get current illumination profile
   */
  getProfile(): IlluminationProfile | null {
    return this.currentProfile;
  }

  /**
   * Reset calibration
   */
  reset(): void {
    this.currentProfile = null;
  }
}

// Factory function
export function createIlluminationEngine(): IlluminationCalibrationEngine {
  return new IlluminationCalibrationEngine();
}
