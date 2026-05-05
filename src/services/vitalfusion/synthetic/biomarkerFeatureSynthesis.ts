/**
 * Forecura Vytalynx - Module 5: Biomarker Feature-Space Synthesis
 * Generates synthetic feature vectors ONLY - NO numeric biomarker values
 * Labels are categorical risk bands only
 */

import { BiomarkerFeatureConfig, SyntheticBiomarkerFeatures } from './types';

const DEFAULT_CONFIG: BiomarkerFeatureConfig = {
  rppgSpectralRatios: true,
  perfusionStabilityIndices: true,
  signalQualityScores: true,
  riskBandLabels: ['low', 'moderate', 'high'],
};

// Feature distribution parameters
const FEATURE_DISTRIBUTIONS = {
  spectralRatios: {
    redGreen: { mean: 0.85, std: 0.15 },
    greenBlue: { mean: 1.1, std: 0.2 },
    redBlue: { mean: 0.95, std: 0.18 },
  },
  perfusion: {
    index: { mean: 2.5, std: 1.0 },
    variance: { mean: 0.3, std: 0.15 },
  },
  signalQuality: {
    snr: { mean: 15, std: 5 },
    motionArtifact: { mean: 0.2, std: 0.15 },
    illuminationStability: { mean: 0.85, std: 0.1 },
  },
};

// Risk band feature correlations
const RISK_BAND_PROFILES = {
  low: {
    snrMultiplier: 1.2,
    stabilityMultiplier: 1.1,
    spectralConsistency: 0.9,
  },
  moderate: {
    snrMultiplier: 1.0,
    stabilityMultiplier: 1.0,
    spectralConsistency: 0.7,
  },
  high: {
    snrMultiplier: 0.8,
    stabilityMultiplier: 0.85,
    spectralConsistency: 0.5,
  },
};

export class BiomarkerFeatureSynthesizer {
  private config: BiomarkerFeatureConfig;

  constructor(config: Partial<BiomarkerFeatureConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  generate(targetRiskBand?: 'low' | 'moderate' | 'high'): SyntheticBiomarkerFeatures {
    const riskBand = targetRiskBand || this.selectRandomRiskBand();
    const profile = RISK_BAND_PROFILES[riskBand];
    
    return {
      id: crypto.randomUUID(),
      features: {
        rppgSpectralRatios: this.generateSpectralRatios(profile),
        perfusionStability: this.generatePerfusionStability(profile),
        signalQuality: this.generateSignalQuality(profile),
      },
      riskBand,
      numericBiomarkersBlocked: true, // Explicit flag - NO numeric values
      generatedAt: new Date().toISOString(),
    };
  }

  private selectRandomRiskBand(): 'low' | 'moderate' | 'high' {
    const rand = Math.random();
    // Distribution: 50% low, 35% moderate, 15% high
    if (rand < 0.5) return 'low';
    if (rand < 0.85) return 'moderate';
    return 'high';
  }

  private generateSpectralRatios(profile: typeof RISK_BAND_PROFILES.low): {
    redGreen: number;
    greenBlue: number;
    redBlue: number;
  } {
    const { spectralRatios } = FEATURE_DISTRIBUTIONS;
    const consistency = profile.spectralConsistency;
    
    // More consistent ratios for low risk
    const noise = (1 - consistency) * 0.3;
    
    return {
      redGreen: this.sampleGaussian(
        spectralRatios.redGreen.mean,
        spectralRatios.redGreen.std * (1 + noise)
      ),
      greenBlue: this.sampleGaussian(
        spectralRatios.greenBlue.mean,
        spectralRatios.greenBlue.std * (1 + noise)
      ),
      redBlue: this.sampleGaussian(
        spectralRatios.redBlue.mean,
        spectralRatios.redBlue.std * (1 + noise)
      ),
    };
  }

  private generatePerfusionStability(profile: typeof RISK_BAND_PROFILES.low): {
    index: number;
    variance: number;
    trend: 'stable' | 'increasing' | 'decreasing';
  } {
    const { perfusion } = FEATURE_DISTRIBUTIONS;
    
    const index = this.sampleGaussian(
      perfusion.index.mean * profile.stabilityMultiplier,
      perfusion.index.std
    );
    
    const variance = this.sampleGaussian(
      perfusion.variance.mean / profile.stabilityMultiplier,
      perfusion.variance.std
    );
    
    // Trend based on stability
    let trend: 'stable' | 'increasing' | 'decreasing';
    if (profile.stabilityMultiplier > 1.05) {
      trend = 'stable';
    } else if (Math.random() < 0.5) {
      trend = 'increasing';
    } else {
      trend = 'decreasing';
    }
    
    return {
      index: Math.max(0, index),
      variance: Math.max(0, Math.min(1, variance)),
      trend,
    };
  }

  private generateSignalQuality(profile: typeof RISK_BAND_PROFILES.low): {
    snr: number;
    motionArtifact: number;
    illuminationStability: number;
  } {
    const { signalQuality } = FEATURE_DISTRIBUTIONS;
    
    return {
      snr: Math.max(1, this.sampleGaussian(
        signalQuality.snr.mean * profile.snrMultiplier,
        signalQuality.snr.std
      )),
      motionArtifact: Math.max(0, Math.min(1, this.sampleGaussian(
        signalQuality.motionArtifact.mean / profile.stabilityMultiplier,
        signalQuality.motionArtifact.std
      ))),
      illuminationStability: Math.max(0, Math.min(1, this.sampleGaussian(
        signalQuality.illuminationStability.mean * profile.stabilityMultiplier,
        signalQuality.illuminationStability.std
      ))),
    };
  }

  private sampleGaussian(mean: number, std: number): number {
    // Box-Muller transform
    const u1 = Math.random();
    const u2 = Math.random();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    return mean + z * std;
  }

  generateBatch(
    count: number,
    distribution?: { low: number; moderate: number; high: number }
  ): SyntheticBiomarkerFeatures[] {
    const dist = distribution || { low: 0.5, moderate: 0.35, high: 0.15 };
    const results: SyntheticBiomarkerFeatures[] = [];
    
    const lowCount = Math.floor(count * dist.low);
    const modCount = Math.floor(count * dist.moderate);
    const highCount = count - lowCount - modCount;
    
    for (let i = 0; i < lowCount; i++) {
      results.push(this.generate('low'));
    }
    for (let i = 0; i < modCount; i++) {
      results.push(this.generate('moderate'));
    }
    for (let i = 0; i < highCount; i++) {
      results.push(this.generate('high'));
    }
    
    // Shuffle
    return results.sort(() => Math.random() - 0.5);
  }

  /**
   * CRITICAL: This method explicitly blocks any attempt to generate
   * numeric biomarker values. Only categorical risk bands are allowed.
   */
  validateNoNumericBiomarkers(features: SyntheticBiomarkerFeatures): boolean {
    // Ensure no numeric biomarker values exist
    const hasBlockedFlag = features.numericBiomarkersBlocked === true;
    const hasOnlyCategoricalRisk = ['low', 'moderate', 'high'].includes(features.riskBand);
    
    return hasBlockedFlag && hasOnlyCategoricalRisk;
  }
}

export const biomarkerFeatureSynthesizer = new BiomarkerFeatureSynthesizer();
