/**
 * PhysioTrace™ Signal Enhancement: Respiratory-Cardiac Coupling Service
 * Improves adaptive cost, recovery latency, and cross-system reasoning
 * 
 * Generates synthetic respiratory modulation patterns coupled with cardiac signals
 * Phenotype-aware: age reduces coupling strength, BMI affects respiratory amplitude
 * 
 * ❌ NO respiratory condition diagnosis
 * ✅ Upstream of PhysioTrace reasoning
 */

import type { SyntheticIndividual, ECGGroundTruth, FitzpatrickType } from '@/types/syntheticPipelineTypes';

export type BreathingScenario = 'natural' | 'controlled' | 'speech_interference' | 'mild_motion';
export type CouplingStability = 'Stable' | 'Decoupling' | 'Ambiguous';

export interface RespiratoryCardiacCouplingOutput {
  individualId: string;
  
  // Coupling vector: phase alignment values over time
  couplingVector: number[];
  
  // Stability indicator (qualitative)
  stabilityIndicator: CouplingStability;
  
  // Breathing scenario
  breathingScenario: BreathingScenario;
  
  // Respiratory signal (synthetic)
  respiratorySignal: number[];
  respiratoryRate: number; // breaths per minute
  
  // Cardiac reference
  cardiacRRIntervals: number[];
  
  // Phenotype influence
  phenotypeModifiers: {
    ageCouplingReduction: number;    // 0-1, higher = more reduction
    bmiAmplitudeEffect: number;     // 0-1, BMI effect on respiratory amplitude
    fitzpatrick: FitzpatrickType;
  };
  
  generatedAt: string;
}

export class RespiratoryCardiacCouplingService {
  
  static generateCouplingData(
    individuals: SyntheticIndividual[],
    ecgData: ECGGroundTruth[]
  ): RespiratoryCardiacCouplingOutput[] {
    const outputs: RespiratoryCardiacCouplingOutput[] = [];
    const scenarios: BreathingScenario[] = ['natural', 'controlled', 'speech_interference', 'mild_motion'];
    
    for (const individual of individuals) {
      const ecg = ecgData.find(e => e.individualId === individual.id);
      if (!ecg) continue;
      
      const scenario = scenarios[Math.floor(Math.random() * scenarios.length)];
      
      // Age reduces coupling strength (elderly have weaker respiratory sinus arrhythmia)
      const ageCouplingReduction = Math.min(1, Math.max(0, (individual.ageExact - 20) / 80));
      
      // BMI affects respiratory amplitude
      const bmiAmplitudeEffect = Math.min(1, Math.max(0, (individual.bmi - 18) / 30));
      
      // Generate respiratory signal
      const rrCount = ecg.rrIntervals.length;
      const baseRR = 12 + Math.random() * 8; // 12-20 breaths/min
      const respiratorySignal = this.generateRespiratorySignal(rrCount, baseRR, bmiAmplitudeEffect, scenario);
      
      // Compute coupling vector
      const baseCouplingStrength = 0.8 - ageCouplingReduction * 0.5;
      const scenarioReduction = scenario === 'natural' ? 0 : scenario === 'controlled' ? -0.1 : scenario === 'speech_interference' ? 0.3 : 0.2;
      const effectiveCoupling = Math.max(0, baseCouplingStrength - scenarioReduction);
      
      const couplingVector = this.computeCouplingVector(ecg.rrIntervals, respiratorySignal, effectiveCoupling);
      
      // Determine stability
      const meanCoupling = couplingVector.reduce((a, b) => a + b, 0) / couplingVector.length;
      const stability: CouplingStability = meanCoupling > 0.5 ? 'Stable' : meanCoupling > 0.2 ? 'Ambiguous' : 'Decoupling';
      
      outputs.push({
        individualId: individual.id,
        couplingVector,
        stabilityIndicator: stability,
        breathingScenario: scenario,
        respiratorySignal,
        respiratoryRate: Math.round(baseRR * 10) / 10,
        cardiacRRIntervals: ecg.rrIntervals.slice(0, 30),
        phenotypeModifiers: {
          ageCouplingReduction: Math.round(ageCouplingReduction * 100) / 100,
          bmiAmplitudeEffect: Math.round(bmiAmplitudeEffect * 100) / 100,
          fitzpatrick: individual.fitzpatrick,
        },
        generatedAt: new Date().toISOString(),
      });
    }
    
    return outputs;
  }
  
  private static generateRespiratorySignal(
    length: number, rate: number, bmiEffect: number, scenario: BreathingScenario
  ): number[] {
    const signal: number[] = [];
    const amplitude = 1.0 - bmiEffect * 0.3;
    const irregularity = scenario === 'speech_interference' ? 0.3 : scenario === 'mild_motion' ? 0.15 : 0.05;
    
    for (let i = 0; i < length; i++) {
      const phase = (i / length) * rate * Math.PI * 2;
      const noise = (Math.random() - 0.5) * irregularity;
      signal.push(Math.sin(phase + noise) * amplitude);
    }
    return signal;
  }
  
  private static computeCouplingVector(
    rrIntervals: number[], respSignal: number[], coupling: number
  ): number[] {
    const windowSize = Math.min(10, rrIntervals.length, respSignal.length);
    const vector: number[] = [];
    
    for (let i = 0; i < windowSize; i++) {
      const baseAlignment = coupling + (Math.random() - 0.5) * 0.2;
      vector.push(Math.max(0, Math.min(1, baseAlignment)));
    }
    return vector;
  }
  
  static getCoverageStats(outputs: RespiratoryCardiacCouplingOutput[]) {
    const scenarioCounts: Record<string, number> = {};
    const stabilityCounts: Record<string, number> = {};
    
    for (const o of outputs) {
      scenarioCounts[o.breathingScenario] = (scenarioCounts[o.breathingScenario] || 0) + 1;
      stabilityCounts[o.stabilityIndicator] = (stabilityCounts[o.stabilityIndicator] || 0) + 1;
    }
    
    return { scenarios: scenarioCounts, stability: stabilityCounts, total: outputs.length };
  }
}
