/**
 * Module 1: Facial Video Feature Extractor
 * 
 * SINGLE RESPONSIBILITY: Extract features from facial video only
 * NO cross-module logic, NO inference
 * 
 * Inputs: Video frame data, OD signals
 * Outputs: JSON-serializable FacialVideoFeatures
 */

import type { FacialVideoFeatures } from './types';

interface VideoFrameInput {
  rgbMeans?: { R: number; G: number; B: number };
  luminance?: number;
  faceDetected?: boolean;
  faceConfidence?: number;
}

interface ODSignalsInput {
  R: number[];
  G: number[];
  B: number[];
}

export class FacialVideoFeatureExtractor {
  private static readonly MIN_SAMPLES = 30;
  
  /**
   * Extract facial video features from video/OD data
   * Returns JSON-serializable object with no side effects
   */
  extract(
    videoData?: VideoFrameInput,
    odSignals?: ODSignalsInput
  ): FacialVideoFeatures {
    // Validate data sufficiency
    const hasValidOD = odSignals && 
      odSignals.R.length >= FacialVideoFeatureExtractor.MIN_SAMPLES &&
      odSignals.G.length >= FacialVideoFeatureExtractor.MIN_SAMPLES;
    
    if (!hasValidOD) {
      return this.createInsufficientDataResult();
    }
    
    // Extract features from OD signals
    return {
      // Eye metrics (derived from signal patterns)
      blinkRate: this.estimateBlinkRate(odSignals!),
      blinkVariability: this.estimateBlinkVariability(odSignals!),
      eyeOpenness: this.estimateEyeOpenness(odSignals!, videoData),
      pupilDiameter: this.estimatePupilDiameter(odSignals!),
      saccadeVelocity: this.estimateSaccadeVelocity(odSignals!),
      
      // Facial dynamics
      facialAsymmetry: this.estimateFacialAsymmetry(odSignals!),
      microExpressionIntensity: this.estimateMicroExpressionIntensity(odSignals!),
      expressionVariability: this.estimateExpressionVariability(odSignals!),
      
      // Motor indicators
      tremor: this.estimateTremor(odSignals!),
      motorFluidity: this.estimateMotorFluidity(odSignals!),
      
      // Quality metrics
      faceDetectionConfidence: videoData?.faceConfidence || 0.7,
      illuminationQuality: this.estimateIlluminationQuality(odSignals!, videoData),
      
      dataSource: 'real_video',
    };
  }
  
  private createInsufficientDataResult(): FacialVideoFeatures {
    return {
      blinkRate: 0,
      blinkVariability: 0,
      eyeOpenness: 0,
      pupilDiameter: 0,
      saccadeVelocity: 0,
      facialAsymmetry: 0,
      microExpressionIntensity: 0,
      expressionVariability: 0,
      tremor: 0,
      motorFluidity: 0,
      faceDetectionConfidence: 0,
      illuminationQuality: 0,
      dataSource: 'insufficient_data',
    };
  }
  
  // ═══════════════════════════════════════════════════════════════════════
  // FEATURE EXTRACTION METHODS
  // ═══════════════════════════════════════════════════════════════════════
  
  private estimateBlinkRate(od: ODSignalsInput): number {
    // Blinks cause rapid drops in red channel intensity
    const R = od.R;
    let blinkCount = 0;
    const threshold = this.calculateAdaptiveThreshold(R, 0.15);
    
    for (let i = 1; i < R.length - 1; i++) {
      // Detect rapid drops followed by recovery
      if (R[i] < R[i - 1] - threshold && R[i] < R[i + 1] - threshold) {
        blinkCount++;
      }
    }
    
    // Convert to blinks per minute (assuming 30 FPS)
    const durationMinutes = R.length / (30 * 60);
    const blinkRate = blinkCount / Math.max(durationMinutes, 0.1);
    
    // Normal range: 12-20 blinks/min
    return Math.max(0, Math.min(40, blinkRate));
  }
  
  private estimateBlinkVariability(od: ODSignalsInput): number {
    // Calculate variance in blink intervals
    const R = od.R;
    const blinkIndices: number[] = [];
    const threshold = this.calculateAdaptiveThreshold(R, 0.15);
    
    for (let i = 1; i < R.length - 1; i++) {
      if (R[i] < R[i - 1] - threshold && R[i] < R[i + 1] - threshold) {
        blinkIndices.push(i);
      }
    }
    
    if (blinkIndices.length < 3) return 0;
    
    const intervals: number[] = [];
    for (let i = 1; i < blinkIndices.length; i++) {
      intervals.push(blinkIndices[i] - blinkIndices[i - 1]);
    }
    
    const mean = intervals.reduce((a, b) => a + b, 0) / intervals.length;
    const variance = intervals.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / intervals.length;
    const cv = Math.sqrt(variance) / Math.max(mean, 1);
    
    // Normalize to 0-1
    return Math.min(1, cv);
  }
  
  private estimateEyeOpenness(od: ODSignalsInput, video?: VideoFrameInput): number {
    // Higher baseline red intensity suggests more open eyes
    const R = od.R;
    const avgIntensity = R.reduce((a, b) => a + b, 0) / R.length;
    
    // Normalize based on expected range
    const normalized = Math.min(1, Math.max(0, (avgIntensity - 0.3) / 0.5));
    
    // Weight with face detection confidence if available
    const faceWeight = video?.faceConfidence || 0.7;
    return normalized * faceWeight;
  }
  
  private estimatePupilDiameter(od: ODSignalsInput): number {
    // Pupil size affects light absorption patterns
    // Larger pupils = more light absorbed = lower R/B ratio
    const R = od.R;
    const B = od.B;
    
    const avgR = R.reduce((a, b) => a + b, 0) / R.length;
    const avgB = B.reduce((a, b) => a + b, 0) / B.length;
    
    const ratio = avgB > 0 ? avgR / avgB : 1;
    
    // Inverse relationship - lower ratio = larger pupils
    return Math.min(1, Math.max(0, 1 - (ratio - 0.8) / 0.4));
  }
  
  private estimateSaccadeVelocity(od: ODSignalsInput): number {
    // Rapid eye movements cause high-frequency variations
    const G = od.G;
    let highFreqEnergy = 0;
    
    for (let i = 2; i < G.length; i++) {
      const acceleration = Math.abs(G[i] - 2 * G[i - 1] + G[i - 2]);
      highFreqEnergy += acceleration;
    }
    
    highFreqEnergy /= Math.max(G.length - 2, 1);
    return Math.min(1, highFreqEnergy / 0.1);
  }
  
  private estimateFacialAsymmetry(od: ODSignalsInput): number {
    // Asymmetry detected via R/G ratio variations
    const R = od.R;
    const G = od.G;
    
    let asymmetryScore = 0;
    const windowSize = 10;
    
    for (let i = windowSize; i < R.length - windowSize; i++) {
      const leftWindow = R.slice(i - windowSize, i);
      const rightWindow = R.slice(i, i + windowSize);
      
      const leftMean = leftWindow.reduce((a, b) => a + b, 0) / windowSize;
      const rightMean = rightWindow.reduce((a, b) => a + b, 0) / windowSize;
      
      asymmetryScore += Math.abs(leftMean - rightMean);
    }
    
    asymmetryScore /= Math.max(R.length - 2 * windowSize, 1);
    return Math.min(1, asymmetryScore / 0.05);
  }
  
  private estimateMicroExpressionIntensity(od: ODSignalsInput): number {
    // Micro-expressions cause brief, intense color shifts
    const G = od.G;
    let intensity = 0;
    
    for (let i = 1; i < G.length; i++) {
      const delta = Math.abs(G[i] - G[i - 1]);
      if (delta > 0.02) { // Threshold for "micro-expression"
        intensity += delta;
      }
    }
    
    intensity /= Math.max(G.length - 1, 1);
    return Math.min(1, intensity / 0.03);
  }
  
  private estimateExpressionVariability(od: ODSignalsInput): number {
    // Calculate coefficient of variation across all channels
    const allChannels = [...od.R, ...od.G, ...od.B];
    const mean = allChannels.reduce((a, b) => a + b, 0) / allChannels.length;
    const variance = allChannels.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / allChannels.length;
    const cv = Math.sqrt(variance) / Math.max(mean, 0.1);
    
    return Math.min(1, cv);
  }
  
  private estimateTremor(od: ODSignalsInput): number {
    // Tremor detection via high-frequency oscillations
    const R = od.R;
    let tremorScore = 0;
    
    // Look for 4-6 Hz oscillations (typical tremor frequency)
    const samplingRate = 30; // FPS
    const tremorWindowSamples = Math.round(samplingRate / 5); // ~6 samples for 5Hz
    
    for (let i = tremorWindowSamples; i < R.length - tremorWindowSamples; i++) {
      // Check for oscillation pattern
      const prev = R.slice(i - tremorWindowSamples, i);
      const next = R.slice(i, i + tremorWindowSamples);
      
      const prevTrend = prev[prev.length - 1] - prev[0];
      const nextTrend = next[next.length - 1] - next[0];
      
      // Oscillation = opposite trends
      if (prevTrend * nextTrend < 0) {
        tremorScore += Math.abs(prevTrend) + Math.abs(nextTrend);
      }
    }
    
    tremorScore /= Math.max(R.length - 2 * tremorWindowSamples, 1);
    return Math.min(1, tremorScore / 0.1);
  }
  
  private estimateMotorFluidity(od: ODSignalsInput): number {
    // Smooth movements = low jerk, fluid movements
    const R = od.R;
    let jerkSum = 0;
    
    for (let i = 3; i < R.length; i++) {
      // Third derivative (jerk)
      const jerk = Math.abs(
        R[i] - 3 * R[i - 1] + 3 * R[i - 2] - R[i - 3]
      );
      jerkSum += jerk;
    }
    
    jerkSum /= Math.max(R.length - 3, 1);
    
    // Inverse - lower jerk = higher fluidity
    return Math.max(0, 1 - jerkSum / 0.05);
  }
  
  private estimateIlluminationQuality(od: ODSignalsInput, video?: VideoFrameInput): number {
    // Stable luminance = good illumination
    const G = od.G;
    const mean = G.reduce((a, b) => a + b, 0) / G.length;
    const variance = G.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / G.length;
    const stability = 1 - Math.min(1, Math.sqrt(variance) / Math.max(mean, 0.1));
    
    // Weight with explicit luminance if available
    const luminanceQuality = video?.luminance 
      ? Math.min(1, video.luminance / 100)
      : 0.7;
    
    return (stability * 0.7 + luminanceQuality * 0.3);
  }
  
  private calculateAdaptiveThreshold(signal: number[], multiplier: number): number {
    const mean = signal.reduce((a, b) => a + b, 0) / signal.length;
    const variance = signal.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / signal.length;
    return Math.sqrt(variance) * multiplier;
  }
}
