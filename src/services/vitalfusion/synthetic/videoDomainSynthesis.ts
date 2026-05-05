/**
 * Forecura Vytalynx - Module 2: Video Domain Synthesis Layer
 * Re-projects synthetic rPPG into facial pixel signals
 * NOTE: Does NOT generate synthetic faces or identities
 */

import { 
  VideoDomainConfig, 
  SyntheticVideoFrameOutput, 
  SyntheticRPPGOutput 
} from './types';

const DEFAULT_CONFIG: VideoDomainConfig = {
  lighting: { min: 20, max: 1200 }, // lux
  whiteBalanceDrift: 0.05,
  cameraNoise: 0.02,
  compressionArtifacts: 0.1,
  rollingShutterEffect: true,
  frameDropProbability: 0.01,
  resolution: { width: 640, height: 480 },
  fps: 30,
};

export class VideoDomainSynthesizer {
  private config: VideoDomainConfig;

  constructor(config: Partial<VideoDomainConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  synthesizeFrames(rppgOutput: SyntheticRPPGOutput): SyntheticVideoFrameOutput[] {
    const frames: SyntheticVideoFrameOutput[] = [];
    const frameCount = rppgOutput.timeSeries.length;
    
    // Generate lighting profile over time
    const lightingProfile = this.generateLightingProfile(frameCount);
    
    // Generate white balance drift
    const wbDrift = this.generateWhiteBalanceDrift(frameCount);
    
    for (let i = 0; i < frameCount; i++) {
      const isDropped = Math.random() < this.config.frameDropProbability;
      
      if (isDropped) {
        frames.push(this.createDroppedFrame(i));
        continue;
      }
      
      const rppgValue = rppgOutput.timeSeries[i];
      const lighting = lightingProfile[i];
      const wb = wbDrift[i];
      
      frames.push({
        frameIndex: i,
        signalConditionedPixels: this.projectRPPGToPixels(rppgValue, lighting),
        illuminationLevel: lighting,
        whiteBalanceOffset: wb,
        noiseLevel: this.calculateFrameNoise(lighting),
        compressionQuality: this.calculateCompressionQuality(),
        isDroppedFrame: false,
        rollingShutterOffset: this.config.rollingShutterEffect 
          ? this.calculateRollingShutterOffset(i) 
          : 0,
      });
    }
    
    return frames;
  }

  private generateLightingProfile(frameCount: number): number[] {
    const { min, max } = this.config.lighting;
    const baseLighting = min + Math.random() * (max - min);
    
    return Array.from({ length: frameCount }, (_, i) => {
      // Slow lighting variation
      const slowVar = Math.sin(2 * Math.PI * 0.01 * i) * 100;
      // Flicker simulation
      const flicker = Math.random() < 0.05 ? (Math.random() - 0.5) * 50 : 0;
      
      return Math.max(min, Math.min(max, baseLighting + slowVar + flicker));
    });
  }

  private generateWhiteBalanceDrift(frameCount: number): { r: number; g: number; b: number }[] {
    const drift = this.config.whiteBalanceDrift;
    
    return Array.from({ length: frameCount }, (_, i) => {
      const phase = 2 * Math.PI * 0.005 * i;
      return {
        r: 1 + drift * Math.sin(phase),
        g: 1 + drift * Math.sin(phase + 2.094), // 120° offset
        b: 1 + drift * Math.sin(phase + 4.188), // 240° offset
      };
    });
  }

  private projectRPPGToPixels(
    rppgValue: number, 
    illumination: number
  ): number[][] {
    // Create a small representative ROI (not full face - privacy preserving)
    const roiSize = 8;
    const pixels: number[][] = [];
    
    // Base intensity scaled by illumination
    const baseIntensity = (illumination / 1200) * 200 + 50;
    
    // rPPG modulates the green channel primarily
    const rppgModulation = rppgValue * 5;
    
    for (let y = 0; y < roiSize; y++) {
      const row: number[] = [];
      for (let x = 0; x < roiSize; x++) {
        // R channel (less affected by rPPG)
        const r = baseIntensity + (Math.random() - 0.5) * this.config.cameraNoise * 255;
        // G channel (primary rPPG signal carrier)
        const g = baseIntensity + rppgModulation + (Math.random() - 0.5) * this.config.cameraNoise * 255;
        // B channel (least affected)
        const b = baseIntensity * 0.9 + (Math.random() - 0.5) * this.config.cameraNoise * 255;
        
        row.push(Math.max(0, Math.min(255, r)));
        row.push(Math.max(0, Math.min(255, g)));
        row.push(Math.max(0, Math.min(255, b)));
      }
      pixels.push(row);
    }
    
    return pixels;
  }

  private calculateFrameNoise(illumination: number): number {
    // Lower light = more noise
    const lightFactor = Math.max(0.1, illumination / 1200);
    return this.config.cameraNoise / lightFactor;
  }

  private calculateCompressionQuality(): number {
    const baseQuality = 1 - this.config.compressionArtifacts;
    const variance = (Math.random() - 0.5) * 0.1;
    return Math.max(0.5, Math.min(1, baseQuality + variance));
  }

  private calculateRollingShutterOffset(frameIndex: number): number {
    // Simulate rolling shutter temporal offset across frame
    const exposureTime = 1 / this.config.fps;
    return (frameIndex % 10) * exposureTime * 0.01;
  }

  private createDroppedFrame(frameIndex: number): SyntheticVideoFrameOutput {
    return {
      frameIndex,
      signalConditionedPixels: [],
      illuminationLevel: 0,
      whiteBalanceOffset: { r: 0, g: 0, b: 0 },
      noiseLevel: 1,
      compressionQuality: 0,
      isDroppedFrame: true,
      rollingShutterOffset: 0,
    };
  }

  getStatistics(frames: SyntheticVideoFrameOutput[]): {
    droppedFrames: number;
    avgIllumination: number;
    avgNoise: number;
    avgCompression: number;
  } {
    const validFrames = frames.filter(f => !f.isDroppedFrame);
    
    return {
      droppedFrames: frames.length - validFrames.length,
      avgIllumination: validFrames.reduce((s, f) => s + f.illuminationLevel, 0) / validFrames.length,
      avgNoise: validFrames.reduce((s, f) => s + f.noiseLevel, 0) / validFrames.length,
      avgCompression: validFrames.reduce((s, f) => s + f.compressionQuality, 0) / validFrames.length,
    };
  }
}

export const videoDomainSynthesizer = new VideoDomainSynthesizer();
