/**
 * PhysioTrace™ Signal Enhancement: Signal Reliability Estimation Service
 * CRITICAL SAFETY LAYER — Estimates trustworthiness of extracted signals
 * 
 * Generates training data for signal reliability classification
 * Output: reliability states (High/Moderate/Low) + interpretation caution level
 * 
 * ❌ NO quantitative confidence scores, NO health implications
 * ✅ Upstream of PhysioTrace reasoning
 */

import type { SyntheticIndividual, RPPGSynthesisOutput, VideoDomainMetadata, FitzpatrickType } from '@/types/syntheticPipelineTypes';

export type ReliabilityState = 'High' | 'Moderate' | 'Low';
export type CautionLevel = 'None' | 'Advisory' | 'Elevated';

export interface SignalReliabilityOutput {
  individualId: string;
  
  // Reliability state (qualitative)
  reliabilityState: ReliabilityState;
  
  // Recommended interpretation caution
  cautionLevel: CautionLevel;
  
  // Input feature summary (what was evaluated)
  inputFeatures: {
    signalConsistency: number;        // 0-1
    environmentalStability: number;   // 0-1
    motionArtifactLevel: number;      // 0-1 (lower = better)
    historicalStability: number;      // 0-1
    snrDb: number;
    sqiScore: number;
    luxLevel: number;
  };
  
  // Reasoning (non-diagnostic)
  reliabilityFactors: string[];       // e.g., "Low ambient light detected", "Motion artifacts present"
  
  // Phenotype
  phenotype: {
    fitzpatrick: FitzpatrickType;
    age: number;
    bmi: number;
  };
  
  generatedAt: string;
}

export class SignalReliabilityEstimationService {
  
  static generateReliabilityData(
    individuals: SyntheticIndividual[],
    rppgData: RPPGSynthesisOutput[],
    videoData?: VideoDomainMetadata[]
  ): SignalReliabilityOutput[] {
    const outputs: SignalReliabilityOutput[] = [];
    
    for (const individual of individuals) {
      const rppg = rppgData.find(r => r.individualId === individual.id);
      if (!rppg) continue;
      
      const video = videoData?.find(v => v.individualId === individual.id);
      
      // Compute input features
      const signalConsistency = Math.min(1, rppg.sqi * 1.1);
      const snrDb = rppg.snr;
      const sqiScore = rppg.sqi;
      const luxLevel = video?.lux || (200 + Math.random() * 800);
      const motionArtifactLevel = video ? video.totalMotionScore : Math.random() * 0.5;
      const environmentalStability = Math.min(1, luxLevel / 800);
      const historicalStability = 0.5 + Math.random() * 0.5; // Simulated
      
      // Determine reliability state
      const compositeScore = (
        signalConsistency * 0.3 +
        environmentalStability * 0.2 +
        (1 - motionArtifactLevel) * 0.25 +
        historicalStability * 0.15 +
        Math.min(1, snrDb / 20) * 0.1
      );
      
      const reliabilityState: ReliabilityState = compositeScore > 0.7 ? 'High' : compositeScore > 0.4 ? 'Moderate' : 'Low';
      const cautionLevel: CautionLevel = reliabilityState === 'High' ? 'None' : reliabilityState === 'Moderate' ? 'Advisory' : 'Elevated';
      
      // Generate reasoning factors
      const factors: string[] = [];
      if (luxLevel < 100) factors.push('Low ambient light detected');
      if (motionArtifactLevel > 0.3) factors.push('Motion artifacts present');
      if (sqiScore < 0.5) factors.push('Signal quality below optimal threshold');
      if (snrDb < 5) factors.push('Low signal-to-noise ratio');
      if (signalConsistency < 0.5) factors.push('Inconsistent signal patterns');
      if (factors.length === 0) factors.push('All signal quality indicators within acceptable range');
      
      outputs.push({
        individualId: individual.id,
        reliabilityState,
        cautionLevel,
        inputFeatures: {
          signalConsistency: Math.round(signalConsistency * 100) / 100,
          environmentalStability: Math.round(environmentalStability * 100) / 100,
          motionArtifactLevel: Math.round(motionArtifactLevel * 100) / 100,
          historicalStability: Math.round(historicalStability * 100) / 100,
          snrDb: Math.round(snrDb * 100) / 100,
          sqiScore: Math.round(sqiScore * 100) / 100,
          luxLevel: Math.round(luxLevel),
        },
        reliabilityFactors: factors,
        phenotype: {
          fitzpatrick: individual.fitzpatrick,
          age: individual.ageExact,
          bmi: individual.bmi,
        },
        generatedAt: new Date().toISOString(),
      });
    }
    
    return outputs;
  }
  
  static getCoverageStats(outputs: SignalReliabilityOutput[]) {
    const reliabilityCounts: Record<string, number> = {};
    const cautionCounts: Record<string, number> = {};
    for (const o of outputs) {
      reliabilityCounts[o.reliabilityState] = (reliabilityCounts[o.reliabilityState] || 0) + 1;
      cautionCounts[o.cautionLevel] = (cautionCounts[o.cautionLevel] || 0) + 1;
    }
    return { reliability: reliabilityCounts, caution: cautionCounts, total: outputs.length };
  }
}
