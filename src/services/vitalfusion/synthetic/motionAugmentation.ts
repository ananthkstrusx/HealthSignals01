/**
 * Forecura VitalLynx - Module 4: Motion-Conditioned Data Augmentation
 * Simulates head motion, talking, coughing, breathing artifacts
 */

import { 
  MotionAugmentationConfig, 
  MotionAugmentationOutput,
  MotionFrameAnnotation 
} from './types';

const DEFAULT_CONFIG: MotionAugmentationConfig = {
  headYaw: { min: -15, max: 15 },
  headPitch: { min: -10, max: 10 },
  headRoll: { min: -5, max: 5 },
  talkingProbability: 0.3,
  coughingProbability: 0.02,
  breathingAmplitude: 0.5,
};

// Motion corruption thresholds
const CORRUPTION_THRESHOLDS = {
  yaw: 10,      // degrees
  pitch: 8,
  roll: 4,
  combinedMotion: 12,
};

export class MotionAugmenter {
  private config: MotionAugmentationConfig;

  constructor(config: Partial<MotionAugmentationConfig> = {}) {
    this.config = { ...DEFAULT_CONFIG, ...config };
  }

  augmentFrames(frameCount: number, fps: number = 30): MotionAugmentationOutput {
    const annotations: MotionFrameAnnotation[] = [];
    const corruptedSegments: { start: number; end: number; reason: string }[] = [];
    const cleanSegments: { start: number; end: number }[] = [];
    
    // Generate motion profiles
    const yawProfile = this.generateMotionProfile(frameCount, 'yaw');
    const pitchProfile = this.generateMotionProfile(frameCount, 'pitch');
    const rollProfile = this.generateMotionProfile(frameCount, 'roll');
    
    // Generate activity events
    const talkingEvents = this.generateTalkingEvents(frameCount, fps);
    const coughingEvents = this.generateCoughingEvents(frameCount, fps);
    const breathingPhases = this.generateBreathingPhases(frameCount, fps);
    
    let currentSegmentStart = 0;
    let currentSegmentCorrupted = false;
    let currentCorruptionReason = '';
    
    for (let i = 0; i < frameCount; i++) {
      const yaw = yawProfile[i];
      const pitch = pitchProfile[i];
      const roll = rollProfile[i];
      const isTalking = talkingEvents[i];
      const isCoughing = coughingEvents[i];
      const breathingPhase = breathingPhases[i];
      
      // Determine if frame is corrupted
      const { isCorrupted, reason } = this.evaluateFrameCorruption(
        yaw, pitch, roll, isTalking, isCoughing
      );
      
      annotations.push({
        frameIndex: i,
        yaw,
        pitch,
        roll,
        isTalking,
        isCoughing,
        breathingPhase,
        isCorrupted,
        corruptionReason: reason,
      });
      
      // Track segments
      if (isCorrupted !== currentSegmentCorrupted) {
        if (currentSegmentCorrupted) {
          corruptedSegments.push({
            start: currentSegmentStart,
            end: i - 1,
            reason: currentCorruptionReason,
          });
        } else if (i > 0) {
          cleanSegments.push({
            start: currentSegmentStart,
            end: i - 1,
          });
        }
        currentSegmentStart = i;
        currentSegmentCorrupted = isCorrupted;
        currentCorruptionReason = reason || '';
      }
    }
    
    // Close final segment
    if (currentSegmentCorrupted) {
      corruptedSegments.push({
        start: currentSegmentStart,
        end: frameCount - 1,
        reason: currentCorruptionReason,
      });
    } else {
      cleanSegments.push({
        start: currentSegmentStart,
        end: frameCount - 1,
      });
    }
    
    return {
      frameAnnotations: annotations,
      corruptedSegments,
      cleanSegments,
      overallMotionScore: this.calculateOverallMotionScore(annotations),
    };
  }

  private generateMotionProfile(
    frameCount: number,
    axis: 'yaw' | 'pitch' | 'roll'
  ): number[] {
    const range = this.config[`head${axis.charAt(0).toUpperCase() + axis.slice(1)}` as keyof MotionAugmentationConfig] as { min: number; max: number };
    const profile: number[] = [];
    
    // Generate smooth random walk with occasional rapid movements
    let current = 0;
    const smoothness = 0.95;
    
    for (let i = 0; i < frameCount; i++) {
      // Occasional rapid head movement
      if (Math.random() < 0.01) {
        current = range.min + Math.random() * (range.max - range.min);
      } else {
        // Smooth drift
        const drift = (Math.random() - 0.5) * 2;
        current = current * smoothness + drift * (1 - smoothness);
        current = Math.max(range.min, Math.min(range.max, current));
      }
      profile.push(current);
    }
    
    return profile;
  }

  private generateTalkingEvents(frameCount: number, fps: number): boolean[] {
    const events: boolean[] = new Array(frameCount).fill(false);
    const avgTalkDuration = fps * 2; // 2 seconds average talk duration
    const avgPauseDuration = fps * 3; // 3 seconds average pause
    
    let i = 0;
    while (i < frameCount) {
      // Pause
      const pauseDuration = Math.floor(avgPauseDuration * (0.5 + Math.random()));
      i += pauseDuration;
      
      // Talk if probability met
      if (Math.random() < this.config.talkingProbability && i < frameCount) {
        const talkDuration = Math.floor(avgTalkDuration * (0.5 + Math.random()));
        for (let j = 0; j < talkDuration && i + j < frameCount; j++) {
          events[i + j] = true;
        }
        i += talkDuration;
      }
    }
    
    return events;
  }

  private generateCoughingEvents(frameCount: number, fps: number): boolean[] {
    const events: boolean[] = new Array(frameCount).fill(false);
    const coughDuration = Math.floor(fps * 0.5); // 0.5 second cough
    
    for (let i = 0; i < frameCount; i++) {
      if (Math.random() < this.config.coughingProbability / fps) {
        for (let j = 0; j < coughDuration && i + j < frameCount; j++) {
          events[i + j] = true;
        }
        i += coughDuration;
      }
    }
    
    return events;
  }

  private generateBreathingPhases(frameCount: number, fps: number): number[] {
    const breathingRate = 15; // breaths per minute
    const breathingFreq = breathingRate / 60; // Hz
    
    return Array.from({ length: frameCount }, (_, i) => {
      const t = i / fps;
      const phase = Math.sin(2 * Math.PI * breathingFreq * t);
      return phase * this.config.breathingAmplitude;
    });
  }

  private evaluateFrameCorruption(
    yaw: number,
    pitch: number,
    roll: number,
    isTalking: boolean,
    isCoughing: boolean
  ): { isCorrupted: boolean; reason?: string } {
    const reasons: string[] = [];
    
    if (Math.abs(yaw) > CORRUPTION_THRESHOLDS.yaw) {
      reasons.push('excessive_yaw');
    }
    if (Math.abs(pitch) > CORRUPTION_THRESHOLDS.pitch) {
      reasons.push('excessive_pitch');
    }
    if (Math.abs(roll) > CORRUPTION_THRESHOLDS.roll) {
      reasons.push('excessive_roll');
    }
    
    const combinedMotion = Math.sqrt(yaw * yaw + pitch * pitch + roll * roll);
    if (combinedMotion > CORRUPTION_THRESHOLDS.combinedMotion) {
      reasons.push('combined_motion');
    }
    
    if (isCoughing) {
      reasons.push('coughing');
    }
    
    // Talking causes mild corruption
    if (isTalking && Math.random() < 0.3) {
      reasons.push('talking_artifact');
    }
    
    return {
      isCorrupted: reasons.length > 0,
      reason: reasons.join(', '),
    };
  }

  private calculateOverallMotionScore(annotations: MotionFrameAnnotation[]): number {
    const cleanFrames = annotations.filter(a => !a.isCorrupted).length;
    return cleanFrames / annotations.length;
  }

  applyMotionToSignal(
    signal: number[],
    augmentation: MotionAugmentationOutput
  ): number[] {
    return signal.map((value, i) => {
      const annotation = augmentation.frameAnnotations[i];
      if (!annotation) return value;
      
      if (annotation.isCorrupted) {
        // Add motion-induced noise
        const motionNoise = (Math.random() - 0.5) * 0.5;
        return value + motionNoise;
      }
      
      // Add subtle breathing modulation
      return value + annotation.breathingPhase * 0.05;
    });
  }
}

export const motionAugmenter = new MotionAugmenter();
