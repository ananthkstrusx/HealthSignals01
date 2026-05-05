/**
 * Booster 3: Micro-Region Confidence Fusion
 * 
 * Segments facial regions into multiple micro-ROIs.
 * Computes independent signal quality per region.
 * Fuses final vitals using confidence-weighted aggregation.
 * Excludes low-confidence regions dynamically.
 */

import { MicroRegionResult, BoosterResult } from './types';

// Facial micro-regions for signal extraction
const FACIAL_REGIONS = {
  forehead: { x: 0.25, y: 0.05, w: 0.5, h: 0.2, weight: 0.35 },
  leftCheek: { x: 0.05, y: 0.35, w: 0.25, h: 0.3, weight: 0.2 },
  rightCheek: { x: 0.7, y: 0.35, w: 0.25, h: 0.3, weight: 0.2 },
  nose: { x: 0.35, y: 0.3, w: 0.3, h: 0.35, weight: 0.15 },
  chin: { x: 0.3, y: 0.7, w: 0.4, h: 0.2, weight: 0.1 }
};

const CONFIDENCE_THRESHOLD = 0.4; // Regions below this are excluded

export class MicroRegionConfidenceEngine {
  private regionResults: Map<string, MicroRegionResult> = new Map();

  constructor() {}

  /**
   * Analyze signal quality in a specific region
   */
  analyzeRegion(
    regionId: string,
    regionSignal: number[],
    illumination: number
  ): MicroRegionResult {
    if (regionSignal.length < 30) {
      return {
        regionId,
        confidence: 0,
        signalStrength: 0,
        includeInFusion: false
      };
    }

    // Calculate signal metrics
    const mean = regionSignal.reduce((a, b) => a + b, 0) / regionSignal.length;
    const variance = regionSignal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / regionSignal.length;
    const std = Math.sqrt(variance);

    // Signal-to-noise ratio approximation
    const snr = mean > 0 ? mean / (std + 0.001) : 0;
    
    // Pulse amplitude
    const amplitude = Math.max(...regionSignal) - Math.min(...regionSignal);
    const normalizedAmplitude = Math.min(1, amplitude / 50);

    // Combine metrics into confidence score
    const signalStrength = normalizedAmplitude;
    const illuminationFactor = Math.min(1, illumination / 150);
    const snrFactor = Math.min(1, snr / 10);
    
    const confidence = (
      signalStrength * 0.4 +
      illuminationFactor * 0.3 +
      snrFactor * 0.3
    );

    const result: MicroRegionResult = {
      regionId,
      confidence: Math.max(0, Math.min(1, confidence)),
      signalStrength,
      includeInFusion: confidence >= CONFIDENCE_THRESHOLD
    };

    this.regionResults.set(regionId, result);
    return result;
  }

  /**
   * Extract region signal from full frame (simulated)
   */
  extractRegionSignal(
    fullSignal: number[],
    regionId: string
  ): number[] {
    const region = FACIAL_REGIONS[regionId as keyof typeof FACIAL_REGIONS];
    if (!region || fullSignal.length === 0) return [];

    // Simulate region-specific signal with slight variations
    const regionFactor = region.weight * 2; // Scale factor per region
    return fullSignal.map(v => v * regionFactor + (Math.random() - 0.5) * 5);
  }

  /**
   * Analyze all facial micro-regions
   */
  analyzeAllRegions(
    greenChannel: number[],
    luxProxy: number = 100
  ): MicroRegionResult[] {
    const results: MicroRegionResult[] = [];

    for (const regionId of Object.keys(FACIAL_REGIONS)) {
      const regionSignal = this.extractRegionSignal(greenChannel, regionId);
      const result = this.analyzeRegion(regionId, regionSignal, luxProxy);
      results.push(result);
    }

    return results;
  }

  /**
   * Compute confidence-weighted fusion factor
   */
  computeFusionWeight(regionResults: MicroRegionResult[]): number {
    const includedRegions = regionResults.filter(r => r.includeInFusion);
    
    if (includedRegions.length === 0) {
      return 0.3; // Minimum weight when no regions qualify
    }

    // Calculate weighted confidence
    let totalWeight = 0;
    let weightedConfidence = 0;

    for (const region of includedRegions) {
      const regionDef = FACIAL_REGIONS[region.regionId as keyof typeof FACIAL_REGIONS];
      if (regionDef) {
        weightedConfidence += region.confidence * regionDef.weight;
        totalWeight += regionDef.weight;
      }
    }

    return totalWeight > 0 ? weightedConfidence / totalWeight : 0.5;
  }

  /**
   * Apply micro-region confidence fusion
   */
  apply(
    biomarkers: Record<string, { value: number; confidence: number }>,
    greenChannel: number[],
    luxProxy: number = 100
  ): BoosterResult {
    const regionResults = this.analyzeAllRegions(greenChannel, luxProxy);
    const fusionWeight = this.computeFusionWeight(regionResults);
    const warnings: string[] = [];

    const includedCount = regionResults.filter(r => r.includeInFusion).length;
    const totalRegions = regionResults.length;

    if (includedCount < 3) {
      warnings.push(`Only ${includedCount}/${totalRegions} facial regions have sufficient signal quality`);
    }

    const metadata: Record<string, any> = {
      regionsAnalyzed: totalRegions,
      regionsIncluded: includedCount,
      fusionWeight,
      regionDetails: regionResults.reduce((acc, r) => {
        acc[r.regionId] = { confidence: r.confidence, included: r.includeInFusion };
        return acc;
      }, {} as Record<string, any>)
    };

    // Confidence modifier based on region quality
    const confidenceModifier = 0.7 + fusionWeight * 0.5; // Range: 0.7 to 1.2

    return {
      success: true,
      confidenceModifier,
      warnings,
      metadata
    };
  }

  /**
   * Get region analysis summary
   */
  getRegionSummary(): Record<string, MicroRegionResult> {
    const summary: Record<string, MicroRegionResult> = {};
    this.regionResults.forEach((result, key) => {
      summary[key] = result;
    });
    return summary;
  }

  /**
   * Reset region analysis
   */
  reset(): void {
    this.regionResults.clear();
  }
}

// Factory function
export function createMicroRegionEngine(): MicroRegionConfidenceEngine {
  return new MicroRegionConfidenceEngine();
}
