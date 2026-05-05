/**
 * PhysioTrace™ Signal Enhancement: Motion Artifact Classifier Service
 * Prevents false trajectory drift by disambiguating motion from physiology
 * 
 * Three labels ONLY: motion_present, motion_absent, ambiguous
 * Must suppress artifact without flattening physiological dynamics
 * 
 * ❌ NO health state labels, NO medical condition labels
 * ✅ Upstream of PhysioTrace reasoning
 */

import type { SyntheticIndividual, VideoDomainMetadata, FitzpatrickType } from '@/types/syntheticPipelineTypes';

export type MotionLabel = 'motion_present' | 'motion_absent' | 'ambiguous';

export interface MotionArtifactClassifierOutput {
  individualId: string;
  
  // Signal segment (time-series snippet)
  signalSegment: number[];
  segmentDurationMs: number;
  
  // Motion label (three classes only)
  motionLabel: MotionLabel;
  
  // Suppression confidence: how confident the classifier should be in suppression
  suppressionConfidence: number; // 0-1
  
  // Artifact characteristics
  artifactProfile: {
    blinkContribution: number;
    swayContribution: number;
    speechContribution: number;
    totalMotionEnergy: number;
  };
  
  // Phenotype metadata
  phenotype: {
    fitzpatrick: FitzpatrickType;
    bmi: number;
    age: number;
  };
  
  generatedAt: string;
}

export class MotionArtifactClassifierService {
  
  static generateClassifierData(
    individuals: SyntheticIndividual[],
    videoData: VideoDomainMetadata[]
  ): MotionArtifactClassifierOutput[] {
    const outputs: MotionArtifactClassifierOutput[] = [];
    
    for (const individual of individuals) {
      const video = videoData.find(v => v.individualId === individual.id);
      
      // Generate 3 segments per individual: one per label class
      const labels: MotionLabel[] = ['motion_present', 'motion_absent', 'ambiguous'];
      
      for (const label of labels) {
        const segmentLength = 30; // ~1 second at 30fps
        const blink = label === 'motion_present' ? 0.3 + Math.random() * 0.5 : label === 'ambiguous' ? 0.1 + Math.random() * 0.15 : Math.random() * 0.05;
        const sway = label === 'motion_present' ? 0.2 + Math.random() * 0.4 : label === 'ambiguous' ? 0.05 + Math.random() * 0.1 : Math.random() * 0.03;
        const speech = label === 'motion_present' ? 0.1 + Math.random() * 0.3 : label === 'ambiguous' ? 0.05 + Math.random() * 0.1 : 0;
        const totalMotion = blink + sway + speech;
        
        // Generate signal with appropriate artifact level
        const signal = this.generateArtifactSignal(segmentLength, totalMotion, label);
        
        // Suppression confidence: high for clear cases, low for ambiguous
        const suppressionConfidence = label === 'motion_present' ? 0.7 + Math.random() * 0.3 :
          label === 'motion_absent' ? 0.85 + Math.random() * 0.15 : 0.3 + Math.random() * 0.3;
        
        outputs.push({
          individualId: individual.id,
          signalSegment: signal,
          segmentDurationMs: Math.round(segmentLength / 30 * 1000),
          motionLabel: label,
          suppressionConfidence: Math.round(suppressionConfidence * 100) / 100,
          artifactProfile: {
            blinkContribution: Math.round(blink * 100) / 100,
            swayContribution: Math.round(sway * 100) / 100,
            speechContribution: Math.round(speech * 100) / 100,
            totalMotionEnergy: Math.round(totalMotion * 100) / 100,
          },
          phenotype: {
            fitzpatrick: individual.fitzpatrick,
            bmi: individual.bmi,
            age: individual.ageExact,
          },
          generatedAt: new Date().toISOString(),
        });
      }
    }
    
    return outputs;
  }
  
  private static generateArtifactSignal(length: number, motionLevel: number, label: MotionLabel): number[] {
    const signal: number[] = [];
    for (let i = 0; i < length; i++) {
      // Base physiological signal (cardiac pulse)
      const physio = Math.sin(i * 0.4) * 0.5;
      // Motion artifact (low-freq drift + high-freq noise)
      const motionArtifact = motionLevel * (Math.sin(i * 0.05) * 0.3 + (Math.random() - 0.5) * 0.4);
      signal.push(physio + motionArtifact);
    }
    return signal;
  }
  
  static getCoverageStats(outputs: MotionArtifactClassifierOutput[]) {
    const labelCounts: Record<string, number> = {};
    for (const o of outputs) {
      labelCounts[o.motionLabel] = (labelCounts[o.motionLabel] || 0) + 1;
    }
    return { labels: labelCounts, total: outputs.length };
  }
}
