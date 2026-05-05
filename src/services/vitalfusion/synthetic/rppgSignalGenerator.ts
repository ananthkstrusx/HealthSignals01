/**
 * Forecura Vytalynx - Module 1: Synthetic rPPG Signal Generator
 * Generates physiology-constrained rPPG waveforms
 */

import { SyntheticRPPGConfig, SyntheticRPPGOutput } from './types';

const DEFAULT_CONFIG: SyntheticRPPGConfig = {
  hrRange: { min: 40, max: 160 },
  hrvMetrics: {
    rmssd: { min: 10, max: 100 },
    sdnn: { min: 20, max: 150 },
    lfHfRatio: { min: 0.5, max: 4.0 },
  },
  rsaCoupling: 0.3,
  perfusionAmplitudeVariance: 0.15,
  phaseNoise: 0.05,
  motionJitter: 0.1,
  durationSeconds: 60,
  samplingRate: 30,
};

// Physiological plausibility rules
const PLAUSIBILITY_RULES = {
  hrHrvCorrelation: -0.3, // Higher HR = lower HRV
  rsaFrequencyRange: { min: 0.15, max: 0.4 }, // Hz
  maxPerfusionVariance: 0.5,
  maxPhaseNoise: 0.2,
  maxMotionJitter: 0.4,
};

export class SyntheticRPPGGenerator {
  private config: SyntheticRPPGConfig;

  constructor(config: Partial<SyntheticRPPGConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  generate(): SyntheticRPPGOutput {
    const id = crypto.randomUUID();
    const totalSamples = this.config.durationSeconds * this.config.samplingRate;
    
    // Generate target physiological parameters
    const targetHR = this.generateTargetHR();
    const targetHRV = this.generateTargetHRV(targetHR);
    const rsaStrength = Math.min(this.config.rsaCoupling, 1);
    
    // Generate base PPG waveform
    const { timeSeries, timestamps } = this.generatePPGWaveform(
      totalSamples,
      targetHR,
      targetHRV,
      rsaStrength
    );
    
    // Add perfusion amplitude variance
    const perfusedSignal = this.applyPerfusionVariance(timeSeries);
    
    // Add phase noise
    const noisySignal = this.applyPhaseNoise(perfusedSignal);
    
    // Add motion jitter
    const finalSignal = this.applyMotionJitter(noisySignal);
    
    // Validate physiological plausibility
    const isValid = this.validatePlausibility(finalSignal, targetHR, targetHRV);
    
    // Calculate quality score
    const qualityScore = this.calculateQualityScore(finalSignal);
    
    return {
      id,
      timeSeries: finalSignal,
      timestamps,
      metadata: {
        targetHR,
        targetHRV,
        rsaStrength,
        perfusionIndex: this.calculatePerfusionIndex(finalSignal),
        noiseLevel: this.config.phaseNoise,
        motionArtifacts: this.config.motionJitter,
        generatedAt: new Date().toISOString(),
        configHash: this.hashConfig(),
      },
      qualityScore,
      physiologicallyValid: isValid,
    };
  }

  private generateTargetHR(): number {
    const { min, max } = this.config.hrRange;
    return min + Math.random() * (max - min);
  }

  private generateTargetHRV(hr: number): { rmssd: number; sdnn: number; lfHf: number } {
    const { hrvMetrics } = this.config;
    
    // Apply HR-HRV correlation (higher HR = lower HRV)
    const hrNormalized = (hr - 40) / (160 - 40);
    const hrvReduction = 1 - hrNormalized * Math.abs(PLAUSIBILITY_RULES.hrHrvCorrelation);
    
    const rmssdRange = hrvMetrics.rmssd.max - hrvMetrics.rmssd.min;
    const sdnnRange = hrvMetrics.sdnn.max - hrvMetrics.sdnn.min;
    
    return {
      rmssd: hrvMetrics.rmssd.min + Math.random() * rmssdRange * hrvReduction,
      sdnn: hrvMetrics.sdnn.min + Math.random() * sdnnRange * hrvReduction,
      lfHf: hrvMetrics.lfHfRatio.min + Math.random() * 
            (hrvMetrics.lfHfRatio.max - hrvMetrics.lfHfRatio.min),
    };
  }

  private generatePPGWaveform(
    samples: number,
    hr: number,
    hrv: { rmssd: number; sdnn: number; lfHf: number },
    rsaStrength: number
  ): { timeSeries: number[]; timestamps: number[] } {
    const timeSeries: number[] = [];
    const timestamps: number[] = [];
    
    const baseFreq = hr / 60; // Convert BPM to Hz
    const dt = 1 / this.config.samplingRate;
    
    // RSA frequency (breathing rate ~12-20 breaths/min = 0.2-0.33 Hz)
    const rsaFreq = 0.25;
    
    for (let i = 0; i < samples; i++) {
      const t = i * dt;
      timestamps.push(t);
      
      // Base cardiac pulse
      const cardiacPhase = 2 * Math.PI * baseFreq * t;
      const cardiac = Math.sin(cardiacPhase) * 0.5 + 
                      Math.sin(2 * cardiacPhase) * 0.3 + 
                      Math.sin(3 * cardiacPhase) * 0.1;
      
      // RSA modulation
      const rsaModulation = 1 + rsaStrength * 0.1 * Math.sin(2 * Math.PI * rsaFreq * t);
      
      // HRV-induced frequency modulation
      const hrvModulation = 1 + (hrv.sdnn / 1000) * Math.sin(2 * Math.PI * 0.1 * t);
      
      timeSeries.push(cardiac * rsaModulation * hrvModulation);
    }
    
    return { timeSeries, timestamps };
  }

  private applyPerfusionVariance(signal: number[]): number[] {
    const variance = this.config.perfusionAmplitudeVariance;
    return signal.map((v, i) => {
      const slowVariation = 1 + variance * Math.sin(2 * Math.PI * 0.01 * i);
      return v * slowVariation;
    });
  }

  private applyPhaseNoise(signal: number[]): number[] {
    const noise = this.config.phaseNoise;
    return signal.map(v => v + (Math.random() - 0.5) * 2 * noise);
  }

  private applyMotionJitter(signal: number[]): number[] {
    const jitter = this.config.motionJitter;
    return signal.map((v, i) => {
      // Occasional motion spikes
      const hasMotion = Math.random() < 0.02;
      const motionSpike = hasMotion ? (Math.random() - 0.5) * jitter * 2 : 0;
      return v + motionSpike;
    });
  }

  private validatePlausibility(
    signal: number[],
    targetHR: number,
    targetHRV: { rmssd: number; sdnn: number; lfHf: number }
  ): boolean {
    // Check HR range
    if (targetHR < this.config.hrRange.min || targetHR > this.config.hrRange.max) {
      return false;
    }
    
    // Check HRV ranges
    const { hrvMetrics } = this.config;
    if (targetHRV.rmssd < hrvMetrics.rmssd.min || targetHRV.rmssd > hrvMetrics.rmssd.max) {
      return false;
    }
    
    // Check signal amplitude
    const amplitude = Math.max(...signal) - Math.min(...signal);
    if (amplitude < 0.1 || amplitude > 5) {
      return false;
    }
    
    return true;
  }

  private calculateQualityScore(signal: number[]): number {
    // SNR estimation
    const signalPower = signal.reduce((sum, v) => sum + v * v, 0) / signal.length;
    const noiseEstimate = this.config.phaseNoise * this.config.phaseNoise;
    const snr = signalPower / (noiseEstimate + 0.001);
    
    // Motion artifact penalty
    const motionPenalty = 1 - this.config.motionJitter;
    
    // Perfusion stability
    const perfusionStability = 1 - this.config.perfusionAmplitudeVariance;
    
    return Math.min(1, (snr / 100) * motionPenalty * perfusionStability);
  }

  private calculatePerfusionIndex(signal: number[]): number {
    const acComponent = Math.max(...signal) - Math.min(...signal);
    const dcComponent = signal.reduce((sum, v) => sum + Math.abs(v), 0) / signal.length;
    return (acComponent / (dcComponent + 0.001)) * 100;
  }

  private hashConfig(): string {
    return btoa(JSON.stringify(this.config)).slice(0, 16);
  }

  generateBatch(count: number): SyntheticRPPGOutput[] {
    return Array.from({ length: count }, () => this.generate());
  }
}

export const syntheticRPPGGenerator = new SyntheticRPPGGenerator();
