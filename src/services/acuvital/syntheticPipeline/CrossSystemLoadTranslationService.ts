/**
 * PhysioTrace™ Signal Enhancement: Cross-System Load Translation Service
 * OPTIONAL, ADVANCED — Detects co-movement across physiological domains
 * 
 * Generates longitudinal multi-signal sequences showing co-movement
 * across cardiovascular, autonomic, and metabolic signal clusters
 * 
 * ❌ NO organ-level inference, NO causality claims, NO medical interpretation
 * ✅ Upstream of PhysioTrace reasoning
 */

import type { SyntheticIndividual, CircadianTimeSeries, FitzpatrickType } from '@/types/syntheticPipelineTypes';

export type PhysiologicalDomain = 'cardiovascular' | 'autonomic' | 'metabolic';
export type PersistenceConfidence = 'High' | 'Moderate' | 'Low';

export interface CrossSystemLoadOutput {
  individualId: string;
  
  // Load transfer vectors: directional co-movement between domain pairs
  loadTransferVectors: {
    sourceDomain: PhysiologicalDomain;
    targetDomain: PhysiologicalDomain;
    transferMagnitude: number;       // 0-1
    transferDirection: 'positive' | 'negative' | 'neutral';
    lagHours: number;                // temporal lag before co-movement
  }[];
  
  // Co-movement persistence confidence
  persistenceConfidence: PersistenceConfidence;
  
  // Observation window
  observationWindowHours: number;
  
  // Multi-signal sequence snippets
  domainSignals: Record<PhysiologicalDomain, number[]>;
  
  // Phenotype
  phenotype: {
    fitzpatrick: FitzpatrickType;
    age: number;
    bmi: number;
    conditions: string[];
  };
  
  generatedAt: string;
}

const DOMAIN_PAIRS: [PhysiologicalDomain, PhysiologicalDomain][] = [
  ['cardiovascular', 'autonomic'],
  ['cardiovascular', 'metabolic'],
  ['autonomic', 'metabolic'],
];

export class CrossSystemLoadTranslationService {
  
  static generateLoadTranslationData(
    individuals: SyntheticIndividual[],
    circadianData: CircadianTimeSeries[]
  ): CrossSystemLoadOutput[] {
    const outputs: CrossSystemLoadOutput[] = [];
    
    for (const individual of individuals) {
      const circadian = circadianData.find(c => c.individualId === individual.id);
      if (!circadian) continue;
      
      const windowHours = circadian.durationHours;
      const signalLength = Math.min(48, circadian.hrValues.length);
      
      // Generate domain signals from circadian data
      const cardiovascular = circadian.hrValues.slice(0, signalLength);
      const autonomic = circadian.hrvValues.slice(0, signalLength);
      const metabolic = this.deriveMetabolicProxy(cardiovascular, individual);
      
      // Compute load transfer vectors for each domain pair
      const vectors = DOMAIN_PAIRS.map(([src, tgt]) => {
        const srcSignal = src === 'cardiovascular' ? cardiovascular : src === 'autonomic' ? autonomic : metabolic;
        const tgtSignal = tgt === 'cardiovascular' ? cardiovascular : tgt === 'autonomic' ? autonomic : metabolic;
        
        const correlation = this.computeCorrelation(srcSignal, tgtSignal);
        const lagHours = 1 + Math.random() * 6;
        
        return {
          sourceDomain: src,
          targetDomain: tgt,
          transferMagnitude: Math.round(Math.abs(correlation) * 100) / 100,
          transferDirection: correlation > 0.1 ? 'positive' as const : correlation < -0.1 ? 'negative' as const : 'neutral' as const,
          lagHours: Math.round(lagHours * 10) / 10,
        };
      });
      
      const avgMagnitude = vectors.reduce((s, v) => s + v.transferMagnitude, 0) / vectors.length;
      const persistence: PersistenceConfidence = avgMagnitude > 0.5 ? 'High' : avgMagnitude > 0.25 ? 'Moderate' : 'Low';
      
      outputs.push({
        individualId: individual.id,
        loadTransferVectors: vectors,
        persistenceConfidence: persistence,
        observationWindowHours: windowHours,
        domainSignals: { cardiovascular, autonomic, metabolic },
        phenotype: {
          fitzpatrick: individual.fitzpatrick,
          age: individual.ageExact,
          bmi: individual.bmi,
          conditions: individual.conditions,
        },
        generatedAt: new Date().toISOString(),
      });
    }
    
    return outputs;
  }
  
  private static deriveMetabolicProxy(hrValues: number[], individual: SyntheticIndividual): number[] {
    // Metabolic proxy: influenced by BMI and HR trends
    const bmiWeight = individual.bmi / 25;
    return hrValues.map((hr, i) => {
      const base = hr * 0.3 + bmiWeight * 20;
      const noise = (Math.random() - 0.5) * 5;
      return Math.round((base + noise) * 100) / 100;
    });
  }
  
  private static computeCorrelation(a: number[], b: number[]): number {
    const n = Math.min(a.length, b.length);
    if (n < 3) return 0;
    const meanA = a.slice(0, n).reduce((s, v) => s + v, 0) / n;
    const meanB = b.slice(0, n).reduce((s, v) => s + v, 0) / n;
    let num = 0, denA = 0, denB = 0;
    for (let i = 0; i < n; i++) {
      const da = a[i] - meanA;
      const db = b[i] - meanB;
      num += da * db;
      denA += da * da;
      denB += db * db;
    }
    const den = Math.sqrt(denA * denB);
    return den === 0 ? 0 : Math.round((num / den) * 100) / 100;
  }
  
  static getCoverageStats(outputs: CrossSystemLoadOutput[]) {
    const persistenceCounts: Record<string, number> = {};
    for (const o of outputs) {
      persistenceCounts[o.persistenceConfidence] = (persistenceCounts[o.persistenceConfidence] || 0) + 1;
    }
    return { persistence: persistenceCounts, total: outputs.length };
  }
}
