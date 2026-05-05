/**
 * Inflammation Proxy Node
 * Estimates inflammatory markers from HRV, perfusion, and facial features
 */

import { 
  ProcessingNode, 
  NodeContext, 
  NodeResult,
  clamp 
} from './NodeEngine';
import { 
  computeSignalConfidence,
  computeTemporalStability 
} from './SignalConfidenceCalculator';
import { nodeConfidenceThresholds } from './nodeConfig';

export interface InflammationInput {
  hrv: { rmssd: number; lfHf: number };
  perfusionIndex: number;
  perfusionVariability: number;
  facialRedness: number; // 0-1 scale
  temperature?: number;
  hr: number;
  rr: number;
  sqiGlobal: number;
}

export interface InflammationOutput {
  inflammationProxy: { value: number; confidence: number };
  crpEstimate: { value: number; confidence: number };
  inflammatoryState: 'low' | 'normal' | 'elevated' | 'high';
  autonomicInflammationIndex: { value: number; confidence: number };
}

export class InflammationNode implements ProcessingNode<InflammationInput, InflammationOutput> {
  name = 'InflammationNode';
  version = '2.0.0';

  async process(input: InflammationInput, context: NodeContext): Promise<NodeResult<InflammationOutput>> {
    const startTime = performance.now();
    
    // CALIBRATION-AWARE: Pass context for population-level defaults
    const inflammationProxy = this.computeInflammationProxy(input, context);
    const crpEstimate = this.estimateCRP(inflammationProxy, input, context);
    const autonomicIndex = this.computeAutonomicInflammationIndex(input);
    const inflammatoryState = this.determineInflammatoryState(crpEstimate);
    
    // Compute signal-driven confidence
    const hrvReliability = clamp(0, 1, input.hrv.rmssd / 80);
    const perfusionStability = clamp(0, 1, 1 - input.perfusionVariability);
    
    let confidence = computeSignalConfidence({
      sqiRppg: input.sqiGlobal,
      temporalStability: perfusionStability,
      physiologicConsistency: this.checkInflammatoryConsistency(input, inflammationProxy),
      crossRoiAgreement: hrvReliability,
    });
    
    // Boost confidence if lab anchors available
    const hasLabAnchors = !!context.calibrationState?.labAnchors?.crp;
    if (hasLabAnchors) {
      confidence = Math.min(0.95, confidence * 1.15);
    }
    
    const processingTimeMs = performance.now() - startTime;
    
    return {
      data: {
        inflammationProxy: { value: inflammationProxy, confidence: Math.max(0.35, confidence * 0.85) },
        crpEstimate: { value: crpEstimate, confidence: Math.max(0.35, confidence * 0.75) },
        inflammatoryState,
        autonomicInflammationIndex: { value: autonomicIndex, confidence: Math.max(0.35, confidence * 0.8) },
      },
      confidence,
      uncertainty: 1 - confidence,
      metadata: {
        processingTimeMs,
        signalQuality: input.sqiGlobal,
        suppressed: confidence < nodeConfidenceThresholds.inflammation,
        suppressionReason: confidence < nodeConfidenceThresholds.inflammation 
          ? 'Insufficient signal quality for inflammation estimation' 
          : undefined,
      },
    };
  }

  getRequiredInputs(): string[] {
    return ['hrv', 'perfusionIndex', 'perfusionVariability', 'facialRedness', 'hr', 'rr', 'sqiGlobal'];
  }

  getConfidenceThreshold(): number {
    return nodeConfidenceThresholds.inflammation;
  }

  private computeInflammationProxy(input: InflammationInput, context?: NodeContext): number {
    // POPULATION-LEVEL: Use calibrated baseline or population default (25)
    const populationBaseline = 25;
    const calibratedBaseline = context?.calibrationState?.baselines?.['inflammationBaseline'] ?? populationBaseline;
    let inflammationScore = calibratedBaseline;
    
    // LF/HF ratio: Higher ratio suggests sympathetic activation (inflammation)
    const lfHfEffect = (input.hrv.lfHf - 1.0) * 12;
    inflammationScore += lfHfEffect;
    
    // Low HRV suggests inflammatory state
    const hrvEffect = (60 - Math.min(input.hrv.rmssd, 100)) * 0.25;
    inflammationScore += hrvEffect;
    
    // Perfusion variability: Higher variability may indicate vascular inflammation
    const perfusionEffect = input.perfusionVariability * 25;
    inflammationScore += perfusionEffect;
    
    // Facial redness: Increased redness can indicate inflammation
    const rednessEffect = input.facialRedness * 20;
    inflammationScore += rednessEffect;
    
    // Temperature if available
    if (input.temperature !== undefined && input.temperature > 37.2) {
      const tempEffect = (input.temperature - 37.2) * 12;
      inflammationScore += tempEffect;
    }
    
    // Elevated HR can indicate systemic inflammation
    const hrEffect = (input.hr - 72) * 0.35;
    inflammationScore += hrEffect;
    
    // Elevated RR can indicate inflammation
    const rrEffect = (input.rr - 15) * 1.2;
    inflammationScore += rrEffect;
    
    return clamp(0, 100, Math.round(inflammationScore));
  }

  private estimateCRP(inflammationProxy: number, input: InflammationInput, context?: NodeContext): number {
    // POPULATION-LEVEL: Use calibrated baseline or population default (1.0 mg/L)
    const populationBaseline = 1.0;
    const calibratedBaseline = context?.calibrationState?.baselines?.['crpBaseline'] ?? populationBaseline;
    
    // CRP estimation from inflammation proxy
    // Normal CRP: <3 mg/L, Elevated: 3-10 mg/L, High: >10 mg/L
    
    // Map inflammation proxy (0-100) to CRP adjustment
    let crp = calibratedBaseline + (inflammationProxy / 100 * 8);
    
    // Additional factors
    // Low HRV is associated with elevated CRP
    if (input.hrv.rmssd < 30) {
      crp *= 1.25;
    }
    
    // Temperature effect
    if (input.temperature !== undefined && input.temperature > 37.5) {
      crp += (input.temperature - 37.5) * 4;
    }
    
    // Perfusion variability suggests vascular inflammation
    crp += input.perfusionVariability * 4;
    
    // Lab anchor takes priority if available
    if (context?.calibrationState?.labAnchors?.crp) {
      const labValue = context.calibrationState.labAnchors.crp.value;
      crp = labValue * 0.75 + crp * 0.25;
    }
    
    return clamp(0, 100, Number(crp.toFixed(1)));
  }

  private computeAutonomicInflammationIndex(input: InflammationInput): number {
    // Autonomic-based inflammation index from HRV parameters
    // Based on the cholinergic anti-inflammatory pathway
    
    // Low vagal tone (low RMSSD) = reduced anti-inflammatory capacity
    const vagalTone = Math.min(input.hrv.rmssd, 100) / 100;
    
    // High sympathetic activity (high LF/HF) = pro-inflammatory
    const sympatheticActivity = clamp(0, 1, input.hrv.lfHf / 3);
    
    // Autonomic imbalance indicates inflammation
    const autonomicBalance = vagalTone / (sympatheticActivity + 0.1);
    
    // Convert to 0-100 scale (lower balance = higher inflammation)
    const index = clamp(0, 100, Math.round((1 - clamp(0, 1, autonomicBalance / 2)) * 100));
    
    return index;
  }

  private determineInflammatoryState(crp: number): 'low' | 'normal' | 'elevated' | 'high' {
    if (crp < 1) {
      return 'low';
    } else if (crp < 3) {
      return 'normal';
    } else if (crp < 10) {
      return 'elevated';
    }
    return 'high';
  }

  private checkInflammatoryConsistency(input: InflammationInput, inflammationProxy: number): number {
    let consistency = 0;
    
    // High inflammation should correlate with low HRV
    if ((inflammationProxy > 50 && input.hrv.rmssd < 50) || 
        (inflammationProxy <= 50 && input.hrv.rmssd >= 40)) {
      consistency += 0.35;
    } else {
      consistency += 0.15;
    }
    
    // High inflammation should correlate with high LF/HF
    if ((inflammationProxy > 50 && input.hrv.lfHf > 1.5) || 
        (inflammationProxy <= 50 && input.hrv.lfHf <= 2.0)) {
      consistency += 0.35;
    } else {
      consistency += 0.15;
    }
    
    // High inflammation should correlate with elevated HR
    if ((inflammationProxy > 50 && input.hr > 75) || 
        (inflammationProxy <= 50 && input.hr <= 85)) {
      consistency += 0.30;
    } else {
      consistency += 0.15;
    }
    
    return clamp(0, 1, consistency);
  }
}
