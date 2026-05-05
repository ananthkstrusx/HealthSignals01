/**
 * PhysioTrace™ Signal Enhancement: Microvascular Signal Enhancement Service
 * PRIMARY TRAINING TARGET — Improves SNR for consumer-grade camera input
 * 
 * Generates synthetic training pairs: noisy input vs clean target waveform
 * Covers diverse skin tones, lighting, motion scenarios, camera quality
 * Preserves temporal micro-variations and phase accuracy over amplitude
 * 
 * ❌ NO disease labels, NO diagnostic outputs
 * ✅ Upstream of PhysioTrace reasoning
 */

import type { SyntheticIndividual, RPPGSynthesisOutput, FitzpatrickType } from '@/types/syntheticPipelineTypes';

// ============= OUTPUT TYPES =============

export interface MicrovascularEnhancementOutput {
  individualId: string;
  
  // Degraded input signal (noisy)
  degradedSignal: number[];
  
  // Clean target signal (ground truth for denoising)
  cleanTargetSignal: number[];
  
  // Degradation parameters applied
  degradation: {
    lightingLux: number;           // 25-1200
    motionScenario: 'static' | 'head_movement' | 'blinking' | 'speaking';
    cameraQuality: 'low' | 'medium' | 'high';
    noiseInjectedDb: number;       // SNR degradation in dB
    compressionArtifact: number;   // 0-1
  };
  
  // Phenotype metadata
  phenotype: {
    fitzpatrick: FitzpatrickType;
    melaninIndex: number;
    bmi: number;
    age: number;
  };
  
  // Confidence flags for signal reliability
  confidenceFlags: {
    signalRecoverable: boolean;
    phasePreserved: boolean;
    temporalMicroVariationsIntact: boolean;
    estimatedOutputSNR: number;
  };
  
  generatedAt: string;
}

// ============= LIGHTING CONDITIONS =============

const LIGHTING_CONDITIONS = [
  { name: 'bright_outdoor', luxRange: [800, 1200] as const },
  { name: 'indoor_office', luxRange: [300, 600] as const },
  { name: 'indoor_home', luxRange: [100, 300] as const },
  { name: 'low_light', luxRange: [25, 100] as const },
] as const;

// ============= CAMERA QUALITY PROFILES =============

const CAMERA_PROFILES = {
  low: { noiseFloor: 0.08, compressionRange: [0.3, 0.6] as const, fpsVariance: 0.15 },
  medium: { noiseFloor: 0.04, compressionRange: [0.1, 0.3] as const, fpsVariance: 0.08 },
  high: { noiseFloor: 0.01, compressionRange: [0.0, 0.1] as const, fpsVariance: 0.03 },
} as const;

// ============= SERVICE =============

export class MicrovascularSignalEnhancementService {
  
  /**
   * Generate training pairs for microvascular signal denoising
   */
  static generateTrainingPairs(
    individuals: SyntheticIndividual[],
    rppgData: RPPGSynthesisOutput[],
    variantsPerIndividual: number = 4
  ): MicrovascularEnhancementOutput[] {
    const outputs: MicrovascularEnhancementOutput[] = [];
    
    for (const individual of individuals) {
      const rppg = rppgData.find(r => r.individualId === individual.id);
      if (!rppg) continue;
      
      // Generate multiple degraded variants per individual
      for (let v = 0; v < variantsPerIndividual; v++) {
        const lighting = LIGHTING_CONDITIONS[v % LIGHTING_CONDITIONS.length];
        const motionScenarios = ['static', 'head_movement', 'blinking', 'speaking'] as const;
        const motion = motionScenarios[v % motionScenarios.length];
        const cameraQualities = ['low', 'medium', 'high'] as const;
        const camera = cameraQualities[Math.floor(Math.random() * 3)];
        
        const lux = lighting.luxRange[0] + Math.random() * (lighting.luxRange[1] - lighting.luxRange[0]);
        const profile = CAMERA_PROFILES[camera];
        const compression = profile.compressionRange[0] + Math.random() * (profile.compressionRange[1] - profile.compressionRange[0]);
        
        // Fitzpatrick-aware noise: darker skin tones have higher optical noise
        const fitzNoiseFactor = this.getFitzpatrickNoiseFactor(individual.fitzpatrick);
        const lightingNoiseFactor = Math.max(0.5, 1 - (lux / 1200));
        const motionNoiseFactor = motion === 'static' ? 0 : motion === 'blinking' ? 0.1 : motion === 'speaking' ? 0.2 : 0.3;
        
        const totalNoise = (profile.noiseFloor + fitzNoiseFactor * 0.03 + lightingNoiseFactor * 0.05 + motionNoiseFactor * 0.04);
        const noiseDb = -20 * Math.log10(1 / Math.max(totalNoise, 0.001));
        
        // Generate clean and degraded signals
        const cleanSignal = rppg.cheekSignal.length > 0 ? rppg.cheekSignal : rppg.rgbSignal.green;
        const degradedSignal = this.degradeSignal(cleanSignal, totalNoise, compression, motionNoiseFactor);
        
        const estimatedOutputSNR = rppg.snr - noiseDb * 0.5;
        
        outputs.push({
          individualId: individual.id,
          degradedSignal,
          cleanTargetSignal: cleanSignal,
          degradation: {
            lightingLux: Math.round(lux),
            motionScenario: motion,
            cameraQuality: camera,
            noiseInjectedDb: Math.round(noiseDb * 100) / 100,
            compressionArtifact: Math.round(compression * 100) / 100,
          },
          phenotype: {
            fitzpatrick: individual.fitzpatrick,
            melaninIndex: individual.melaninIndex,
            bmi: individual.bmi,
            age: individual.ageExact,
          },
          confidenceFlags: {
            signalRecoverable: estimatedOutputSNR > 3,
            phasePreserved: motionNoiseFactor < 0.25,
            temporalMicroVariationsIntact: totalNoise < 0.12,
            estimatedOutputSNR: Math.round(estimatedOutputSNR * 100) / 100,
          },
          generatedAt: new Date().toISOString(),
        });
      }
    }
    
    return outputs;
  }
  
  /**
   * Fitzpatrick-aware noise scaling
   */
  private static getFitzpatrickNoiseFactor(fitz: FitzpatrickType): number {
    const factors: Record<FitzpatrickType, number> = {
      'I': 0.1, 'II': 0.15, 'III': 0.25, 'IV': 0.4, 'V': 0.6, 'VI': 0.8,
    };
    return factors[fitz];
  }
  
  /**
   * Apply degradation to a clean signal
   */
  private static degradeSignal(
    clean: number[],
    noiseLevel: number,
    compression: number,
    motionFactor: number
  ): number[] {
    return clean.map((val, i) => {
      // Gaussian noise
      const gaussian = (Math.random() + Math.random() + Math.random() - 1.5) * noiseLevel * 2;
      // Compression quantization
      const quantized = compression > 0 ? Math.round(val / (compression * 0.1 + 0.001)) * (compression * 0.1 + 0.001) : val;
      // Motion artifact (low-frequency drift)
      const motionDrift = motionFactor * Math.sin(i * 0.02) * 0.05;
      return quantized + gaussian + motionDrift;
    });
  }
  
  /**
   * Get phenotype coverage statistics
   */
  static getCoverageStats(outputs: MicrovascularEnhancementOutput[]) {
    const fitzCounts: Record<string, number> = {};
    const lightingCounts: Record<string, number> = {};
    const motionCounts: Record<string, number> = {};
    
    for (const o of outputs) {
      fitzCounts[o.phenotype.fitzpatrick] = (fitzCounts[o.phenotype.fitzpatrick] || 0) + 1;
      const lightBin = o.degradation.lightingLux < 100 ? 'low' : o.degradation.lightingLux < 400 ? 'medium' : 'high';
      lightingCounts[lightBin] = (lightingCounts[lightBin] || 0) + 1;
      motionCounts[o.degradation.motionScenario] = (motionCounts[o.degradation.motionScenario] || 0) + 1;
    }
    
    return { fitzpatrick: fitzCounts, lighting: lightingCounts, motion: motionCounts, total: outputs.length };
  }
}
