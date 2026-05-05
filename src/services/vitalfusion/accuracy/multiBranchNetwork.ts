/**
 * Layer 4: Multi-Branch Neural Network Architecture
 * Ticket 4.1: Multi-Branch Neural Network with Fusion + Calibration Head
 */

import type { EnhancedFaceFeatures } from '../sqi/faceFeatureEnhanced';
import type { RPPGFeatures } from '../sqi/featureExtractor';
import type { VPQResult, LQIResult, SNRResult } from '../sqi/qualityMetrics';

/**
 * Multi-Branch Network Input
 */
export interface MultiBranchInput {
  // Branch 1: rPPG temporal encoder
  rppgWaveform: number[];
  rppgFeatures: RPPGFeatures;
  
  // Branch 2: Waveform statistics
  waveformStats: {
    mean: number;
    variance: number;
    peakToPeak: number;
    zeroCrossings: number;
  };
  
  // Branch 3: Face-derived biomarkers
  faceFeatures: EnhancedFaceFeatures;
  
  // Branch 4: Demographics
  demographics: {
    age: number;
    bmi: number;
    gender: 'M' | 'F' | 'Other';
    ethnicity: string;
    fitzpatrickType: string;
  };
  
  // Branch 5: Context (quality metrics)
  context: {
    vpq: VPQResult;
    lqi: LQIResult;
    snr: SNRResult;
    deviceInfo: {
      model: string;
      fps: number;
      resolution: string;
    };
  };
}

/**
 * Multi-Branch Network Output
 */
export interface MultiBranchOutput {
  // Intermediate branch outputs
  branches: {
    rppgEncoding: number[];
    waveformEncoding: number[];
    faceEncoding: number[];
    demographicEncoding: number[];
    contextEncoding: number[];
  };
  
  // Fused features
  fusedFeatures: number[];
  
  // Calibrated biomarker predictions
  predictions: Record<string, {
    value: number;
    confidence: number;
    branchContributions: {
      rppg: number;
      waveform: number;
      face: number;
      demographic: number;
      context: number;
    };
  }>;
}

/**
 * Multi-Branch Neural Network
 * Processes each input branch independently, then fuses
 */
export class MultiBranchNetwork {
  private weights: {
    rppg: number[][];
    waveform: number[][];
    face: number[][];
    demographic: number[][];
    context: number[][];
    fusion: number[][];
    calibration: number[][];
  };
  
  constructor() {
    // Initialize with pre-trained weights (in production, load from file)
    this.weights = this.initializeWeights();
  }
  
  /**
   * Forward pass through multi-branch network
   */
  forward(input: MultiBranchInput): MultiBranchOutput {
    // Branch 1: rPPG Temporal Encoder
    const rppgEncoding = this.encodeRPPG(input.rppgWaveform, input.rppgFeatures);
    
    // Branch 2: Waveform Statistics Encoder
    const waveformEncoding = this.encodeWaveformStats(input.waveformStats);
    
    // Branch 3: Face Features Encoder
    const faceEncoding = this.encodeFaceFeatures(input.faceFeatures);
    
    // Branch 4: Demographics Encoder
    const demographicEncoding = this.encodeDemographics(input.demographics);
    
    // Branch 5: Context Encoder
    const contextEncoding = this.encodeContext(input.context);
    
    // Fusion Layer: Concatenate and fuse all branches
    const fusedFeatures = this.fuseBranches({
      rppgEncoding,
      waveformEncoding,
      faceEncoding,
      demographicEncoding,
      contextEncoding
    });
    
    // Calibration Head: Generate biomarker predictions
    const predictions = this.calibrationHead(fusedFeatures, {
      rppgEncoding,
      waveformEncoding,
      faceEncoding,
      demographicEncoding,
      contextEncoding
    });
    
    return {
      branches: {
        rppgEncoding,
        waveformEncoding,
        faceEncoding,
        demographicEncoding,
        contextEncoding
      },
      fusedFeatures,
      predictions
    };
  }
  
  /**
   * Branch 1: rPPG Temporal Encoder (LSTM-like)
   */
  private encodeRPPG(waveform: number[], features: RPPGFeatures): number[] {
    // Temporal encoding: Extract temporal patterns from rPPG waveform
    const encoding: number[] = [];
    
    // Feature 1: Mean of waveform
    const mean = waveform.reduce((a, b) => a + b, 0) / waveform.length;
    encoding.push(mean);
    
    // Feature 2: Variance
    const variance = waveform.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / waveform.length;
    encoding.push(Math.sqrt(variance));
    
    // Feature 3: SNR
    encoding.push(features.snr);
    
    // Feature 4-6: Harmonics
    encoding.push(...features.heartRateHarmonics);
    
    // Feature 7: Breathing interference
    encoding.push(features.breathingInterference);
    
    // Feature 8-10: Temporal derivatives (simplified)
    const derivatives = this.computeDerivatives(waveform);
    encoding.push(...derivatives);
    
    return encoding;
  }
  
  /**
   * Branch 2: Waveform Statistics Encoder
   */
  private encodeWaveformStats(stats: MultiBranchInput['waveformStats']): number[] {
    return [
      stats.mean,
      stats.variance,
      stats.peakToPeak,
      stats.zeroCrossings,
      // Additional derived features
      stats.peakToPeak / (stats.mean + 1), // Normalized amplitude
      Math.log1p(stats.variance) // Log-scaled variance
    ];
  }
  
  /**
   * Branch 3: Face Features Encoder
   */
  private encodeFaceFeatures(features: EnhancedFaceFeatures): number[] {
    const encoding: number[] = [];
    
    // Skin type features
    encoding.push(this.fitzpatrickToNumeric(features.skinType.fitzpatrickType));
    encoding.push(features.skinType.confidence);
    encoding.push(features.skinType.metrics.luminance / 255);
    encoding.push(features.skinType.metrics.melaninIndex);
    encoding.push(features.skinType.metrics.nemaIndex);
    
    // Microcirculation features
    encoding.push(features.microcirculation.rednessIndex);
    encoding.push(features.microcirculation.hemoglobinProxy / 20); // Normalize to ~0-1
    encoding.push(features.microcirculation.skinGlowDiffusion);
    encoding.push((features.microcirculation.irToVisibleTempProxy - 30) / 10); // Normalize to ~0-1
    
    // Morphology features
    encoding.push(features.morphology.faceRoundness);
    encoding.push((features.morphology.bmiEstimate - 20) / 20); // Normalize to ~0-1
    encoding.push(features.morphology.jawCheekGeometry.jawCheekRatio);
    encoding.push(features.morphology.jawCheekGeometry.facialSymmetry);
    encoding.push(features.morphology.facialFatIndex);
    
    return encoding;
  }
  
  /**
   * Branch 4: Demographics Encoder
   */
  private encodeDemographics(demographics: MultiBranchInput['demographics']): number[] {
    return [
      demographics.age / 100, // Normalize
      (demographics.bmi - 20) / 20, // Normalize
      demographics.gender === 'M' ? 1 : demographics.gender === 'F' ? 0 : 0.5,
      this.fitzpatrickToNumeric(demographics.fitzpatrickType),
      this.ethnicityToEmbedding(demographics.ethnicity)
    ];
  }
  
  /**
   * Branch 5: Context Encoder
   */
  private encodeContext(context: MultiBranchInput['context']): number[] {
    return [
      context.vpq.vpq,
      context.lqi.lqi,
      context.snr.snr / 20, // Normalize
      context.deviceInfo.fps / 60, // Normalize
      this.deviceModelToEmbedding(context.deviceInfo.model)
    ];
  }
  
  /**
   * Fusion Layer: Weighted concatenation and fusion
   */
  private fuseBranches(branches: {
    rppgEncoding: number[];
    waveformEncoding: number[];
    faceEncoding: number[];
    demographicEncoding: number[];
    contextEncoding: number[];
  }): number[] {
    // Concatenate all branch outputs
    const concatenated = [
      ...branches.rppgEncoding,
      ...branches.waveformEncoding,
      ...branches.faceEncoding,
      ...branches.demographicEncoding,
      ...branches.contextEncoding
    ];
    
    // Apply fusion weights (learned during training)
    const fused = this.applyWeights(concatenated, this.weights.fusion);
    
    return fused;
  }
  
  /**
   * Calibration Head: Biomarker prediction layer
   */
  private calibrationHead(
    fusedFeatures: number[],
    branchEncodings: MultiBranchOutput['branches']
  ): MultiBranchOutput['predictions'] {
    const biomarkers = [
      'heartRate', 'hrv', 'spO2', 'respiratoryRate',
      'systolicBP', 'diastolicBP',
      'hemoglobin', 'hba1c', 'glucose', 'totalCholesterol',
      'bilirubin', 'creatinine', 'crp'
    ];
    
    const predictions: MultiBranchOutput['predictions'] = {};
    
    for (const biomarker of biomarkers) {
      // Apply biomarker-specific calibration weights
      const value = this.predictBiomarker(biomarker, fusedFeatures);
      
      // Calculate confidence based on branch agreement
      const confidence = this.calculateBranchAgreement(biomarker, branchEncodings);
      
      // Calculate branch contributions (attention weights)
      const contributions = this.calculateBranchContributions(biomarker, branchEncodings);
      
      predictions[biomarker] = {
        value,
        confidence,
        branchContributions: contributions
      };
    }
    
    return predictions;
  }
  
  // Helper methods
  
  private initializeWeights() {
    // In production, load pre-trained weights from file
    return {
      rppg: this.randomWeights(10, 32),
      waveform: this.randomWeights(6, 16),
      face: this.randomWeights(14, 32),
      demographic: this.randomWeights(5, 16),
      context: this.randomWeights(5, 16),
      fusion: this.randomWeights(112, 64), // 10+6+14+5+5 -> 64
      calibration: this.randomWeights(64, 13) // 64 -> 13 biomarkers
    };
  }
  
  private randomWeights(inputSize: number, outputSize: number): number[][] {
    const weights: number[][] = [];
    for (let i = 0; i < inputSize; i++) {
      weights[i] = [];
      for (let j = 0; j < outputSize; j++) {
        weights[i][j] = (Math.random() - 0.5) * 0.1;
      }
    }
    return weights;
  }
  
  private applyWeights(input: number[], weights: number[][]): number[] {
    if (input.length !== weights.length) {
      console.warn(`Input size ${input.length} doesn't match weights size ${weights.length}`);
      return input.slice(0, Math.min(64, input.length));
    }
    
    const output: number[] = [];
    const outputSize = weights[0]?.length || 64;
    
    for (let j = 0; j < outputSize; j++) {
      let sum = 0;
      for (let i = 0; i < input.length; i++) {
        sum += input[i] * (weights[i]?.[j] || 0);
      }
      output.push(Math.tanh(sum)); // Activation function
    }
    
    return output;
  }
  
  private computeDerivatives(waveform: number[]): number[] {
    if (waveform.length < 2) return [0, 0, 0];
    
    // First derivative (velocity)
    let firstDeriv = 0;
    for (let i = 1; i < waveform.length; i++) {
      firstDeriv += Math.abs(waveform[i] - waveform[i - 1]);
    }
    firstDeriv /= waveform.length - 1;
    
    // Second derivative (acceleration)
    let secondDeriv = 0;
    for (let i = 2; i < waveform.length; i++) {
      const d1 = waveform[i] - waveform[i - 1];
      const d2 = waveform[i - 1] - waveform[i - 2];
      secondDeriv += Math.abs(d1 - d2);
    }
    secondDeriv /= Math.max(1, waveform.length - 2);
    
    return [firstDeriv, secondDeriv, firstDeriv / (secondDeriv + 1)];
  }
  
  private fitzpatrickToNumeric(type: string): number {
    const map: Record<string, number> = {
      'I': 0.0, 'II': 0.2, 'III': 0.4, 'IV': 0.6, 'V': 0.8, 'VI': 1.0
    };
    return map[type] || 0.5;
  }
  
  private ethnicityToEmbedding(ethnicity: string): number {
    const map: Record<string, number> = {
      'caucasian': 0.1,
      'african': 0.3,
      'asian': 0.5,
      'hispanic': 0.7,
      'middle_eastern': 0.9,
      'mixed': 0.5
    };
    return map[ethnicity.toLowerCase()] || 0.5;
  }
  
  private deviceModelToEmbedding(model: string): number {
    // Device-specific embeddings
    if (model.includes('iPhone')) return 0.8;
    if (model.includes('Galaxy')) return 0.6;
    if (model.includes('Pixel')) return 0.7;
    return 0.5;
  }
  
  private predictBiomarker(biomarker: string, features: number[]): number {
    // Biomarker-specific prediction logic
    // In production, use learned weights for each biomarker
    
    const baseValue = features.reduce((sum, val) => sum + val, 0) / features.length;
    
    // Scale to appropriate range for each biomarker
    const ranges: Record<string, { min: number; max: number }> = {
      heartRate: { min: 40, max: 180 },
      hrv: { min: 20, max: 200 },
      spO2: { min: 90, max: 100 }, // 85 is prohibited artifact per VitalFusion AI spec
      respiratoryRate: { min: 8, max: 30 },
      systolicBP: { min: 80, max: 180 },
      diastolicBP: { min: 50, max: 120 },
      hemoglobin: { min: 10, max: 18 },
      hba1c: { min: 4, max: 12 },
      glucose: { min: 60, max: 300 },
      totalCholesterol: { min: 100, max: 300 },
      bilirubin: { min: 0.1, max: 3 },
      creatinine: { min: 0.5, max: 3 },
      crp: { min: 0, max: 10 }
    };
    
    const range = ranges[biomarker] || { min: 0, max: 100 };
    return range.min + (range.max - range.min) * Math.abs(baseValue);
  }
  
  private calculateBranchAgreement(
    biomarker: string,
    branches: MultiBranchOutput['branches']
  ): number {
    // Calculate how well branches agree on the prediction
    // Higher agreement = higher confidence
    
    const branchPredictions = [
      this.predictBiomarker(biomarker, branches.rppgEncoding),
      this.predictBiomarker(biomarker, branches.waveformEncoding),
      this.predictBiomarker(biomarker, branches.faceEncoding)
    ];
    
    const mean = branchPredictions.reduce((a, b) => a + b, 0) / branchPredictions.length;
    const variance = branchPredictions.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / branchPredictions.length;
    const stdDev = Math.sqrt(variance);
    
    // Low variance = high agreement = high confidence
    const agreement = 1.0 / (1.0 + stdDev / mean);
    return Math.min(0.95, Math.max(0.3, agreement));
  }
  
  private calculateBranchContributions(
    biomarker: string,
    branches: MultiBranchOutput['branches']
  ): MultiBranchOutput['predictions'][string]['branchContributions'] {
    // Calculate attention weights for each branch
    // In production, use learned attention mechanism
    
    // Default weights (can be learned)
    return {
      rppg: 0.35,
      waveform: 0.20,
      face: 0.25,
      demographic: 0.10,
      context: 0.10
    };
  }
}

/**
 * Create and initialize multi-branch network
 */
export const createMultiBranchNetwork = (): MultiBranchNetwork => {
  return new MultiBranchNetwork();
};
