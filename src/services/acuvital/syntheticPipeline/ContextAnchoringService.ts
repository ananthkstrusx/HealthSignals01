/**
 * PhysioTrace™ Signal Enhancement: Context Anchoring Service
 * OPTIONAL, LOW RISK — Improves narrative anchoring of trajectory interpretation
 * 
 * Generates synthetic context-aligned physiological adaptation patterns
 * Scenarios: timezone shifts, travel fatigue, schedule disruption, seasonal changes
 * 
 * ❌ NO outcome prediction, NO blame attribution
 * ✅ Upstream of PhysioTrace reasoning
 */

import type { SyntheticIndividual, CircadianTimeSeries, FitzpatrickType } from '@/types/syntheticPipelineTypes';

export type ContextType = 'timezone_shift' | 'travel_fatigue' | 'schedule_disruption' | 'seasonal_change';
export type AlignmentConfidence = 'Strong' | 'Moderate' | 'Weak';

export interface ContextAnchoringOutput {
  individualId: string;
  
  // Context type
  contextType: ContextType;
  
  // Context parameters
  contextParameters: {
    timezoneShiftHours?: number;      // 1-12
    travelDurationHours?: number;     // duration of travel
    scheduleDeviationHours?: number;  // deviation from normal
    seasonalShift?: 'spring' | 'summer' | 'autumn' | 'winter';
  };
  
  // Alignment vector: how physiology aligns with context
  alignmentVector: number[];
  
  // Alignment confidence (qualitative)
  alignmentConfidence: AlignmentConfidence;
  
  // Physiological adaptation pattern
  adaptationPattern: {
    hrAdaptationCurve: number[];      // HR recovery toward baseline
    hrvAdaptationCurve: number[];     // HRV recovery
    adaptationDurationHours: number;  // how long adaptation takes
    isFullyAdapted: boolean;
  };
  
  // Phenotype
  phenotype: {
    fitzpatrick: FitzpatrickType;
    age: number;
    chronotype: string;
  };
  
  generatedAt: string;
}

export class ContextAnchoringService {
  
  static generateContextData(
    individuals: SyntheticIndividual[],
    circadianData: CircadianTimeSeries[]
  ): ContextAnchoringOutput[] {
    const outputs: ContextAnchoringOutput[] = [];
    const contextTypes: ContextType[] = ['timezone_shift', 'travel_fatigue', 'schedule_disruption', 'seasonal_change'];
    
    for (const individual of individuals) {
      const circadian = circadianData.find(c => c.individualId === individual.id);
      if (!circadian) continue;
      
      const ctx = contextTypes[Math.floor(Math.random() * contextTypes.length)];
      
      // Age affects adaptation duration (older = slower adaptation)
      const ageAdaptFactor = 1 + (individual.ageExact - 30) / 60;
      
      const params = this.generateContextParams(ctx);
      const adaptDurationHours = this.computeAdaptationDuration(ctx, params, ageAdaptFactor);
      
      // Generate adaptation curves
      const curveLength = Math.min(24, circadian.hrValues.length);
      const hrCurve = this.generateAdaptationCurve(curveLength, adaptDurationHours);
      const hrvCurve = this.generateAdaptationCurve(curveLength, adaptDurationHours * 1.3);
      
      // Compute alignment vector
      const alignmentVector = hrCurve.map((v, i) => {
        const hrvV = hrvCurve[i] || 0;
        return Math.round(((v + hrvV) / 2) * 100) / 100;
      });
      
      const meanAlignment = alignmentVector.reduce((a, b) => a + b, 0) / alignmentVector.length;
      const confidence: AlignmentConfidence = meanAlignment > 0.6 ? 'Strong' : meanAlignment > 0.3 ? 'Moderate' : 'Weak';
      
      outputs.push({
        individualId: individual.id,
        contextType: ctx,
        contextParameters: params,
        alignmentVector,
        alignmentConfidence: confidence,
        adaptationPattern: {
          hrAdaptationCurve: hrCurve,
          hrvAdaptationCurve: hrvCurve,
          adaptationDurationHours: Math.round(adaptDurationHours * 10) / 10,
          isFullyAdapted: adaptDurationHours < curveLength,
        },
        phenotype: {
          fitzpatrick: individual.fitzpatrick,
          age: individual.ageExact,
          chronotype: individual.chronotype,
        },
        generatedAt: new Date().toISOString(),
      });
    }
    
    return outputs;
  }
  
  private static generateContextParams(ctx: ContextType) {
    switch (ctx) {
      case 'timezone_shift':
        return { timezoneShiftHours: 1 + Math.floor(Math.random() * 12) };
      case 'travel_fatigue':
        return { travelDurationHours: 2 + Math.floor(Math.random() * 20) };
      case 'schedule_disruption':
        return { scheduleDeviationHours: 1 + Math.floor(Math.random() * 8) };
      case 'seasonal_change':
        return { seasonalShift: (['spring', 'summer', 'autumn', 'winter'] as const)[Math.floor(Math.random() * 4)] };
    }
  }
  
  private static computeAdaptationDuration(
    ctx: ContextType, params: any, ageFactor: number
  ): number {
    const baseDuration = ctx === 'timezone_shift' ? (params.timezoneShiftHours || 6) * 2 :
      ctx === 'travel_fatigue' ? (params.travelDurationHours || 8) * 0.8 :
      ctx === 'schedule_disruption' ? (params.scheduleDeviationHours || 4) * 1.5 : 48;
    return baseDuration * ageFactor;
  }
  
  private static generateAdaptationCurve(length: number, adaptDuration: number): number[] {
    const curve: number[] = [];
    for (let i = 0; i < length; i++) {
      // Exponential recovery toward baseline
      const progress = Math.min(1, i / Math.max(1, adaptDuration));
      const value = 1 - Math.exp(-3 * progress);
      curve.push(Math.round(value * 100) / 100);
    }
    return curve;
  }
  
  static getCoverageStats(outputs: ContextAnchoringOutput[]) {
    const contextCounts: Record<string, number> = {};
    const confidenceCounts: Record<string, number> = {};
    for (const o of outputs) {
      contextCounts[o.contextType] = (contextCounts[o.contextType] || 0) + 1;
      confidenceCounts[o.alignmentConfidence] = (confidenceCounts[o.alignmentConfidence] || 0) + 1;
    }
    return { contexts: contextCounts, confidence: confidenceCounts, total: outputs.length };
  }
}
