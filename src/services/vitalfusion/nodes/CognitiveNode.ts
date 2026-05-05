/**
 * Cognitive and Neurophysiology Node
 * Estimates cognitive fatigue, attention, and stress-linked cognitive load
 */

import { 
  ProcessingNode, 
  NodeContext, 
  NodeResult,
  clamp 
} from './NodeEngine';
import { 
  computeSignalConfidence,
  applyCircadianDampening 
} from './SignalConfidenceCalculator';
import { nodeConfidenceThresholds } from './nodeConfig';

export interface CognitiveInput {
  blinkRate: number; // blinks per minute
  blinkVariability: number;
  microExpressions: {
    eyeOpenness: number;
    browPosition: number;
    mouthTension: number;
  };
  hrv: { rmssd: number; lfHf: number };
  rr: number;
  hr: number;
  sqiGlobal: number;
}

export interface CognitiveOutput {
  fatigue: { value: number; confidence: number };
  attention: { value: number; confidence: number };
  stressCognitiveLoad: { value: number; confidence: number };
  alertness: { value: number; confidence: number };
  cognitiveReserve: { value: number; confidence: number };
}

export class CognitiveNode implements ProcessingNode<CognitiveInput, CognitiveOutput> {
  name = 'CognitiveNode';
  version = '2.0.0';

  async process(input: CognitiveInput, context: NodeContext): Promise<NodeResult<CognitiveOutput>> {
    const startTime = performance.now();
    
    // Compute cognitive metrics from facial and autonomic signals
    const fatigue = this.computeFatigue(input);
    const attention = this.computeAttention(input);
    const stressCognitiveLoad = this.computeStressCognitiveLoad(input);
    const alertness = this.computeAlertness(input);
    const cognitiveReserve = this.computeCognitiveReserve(fatigue, attention, alertness);
    
    // Compute synchrony between facial dynamics and autonomic signals
    const synchrony = this.computeFacialAutonomicSynchrony(input);
    
    // Compute signal-driven confidence
    let confidence = computeSignalConfidence({
      sqiRppg: input.sqiGlobal,
      temporalStability: synchrony,
      physiologicConsistency: this.checkCognitiveConsistency(fatigue, attention, alertness),
      crossRoiAgreement: input.sqiGlobal,
    });
    
    // Apply circadian dampening if available
    if (context.circadianDampening) {
      confidence = applyCircadianDampening(confidence, 'cognitive', context.circadianDampening);
    }
    
    const processingTimeMs = performance.now() - startTime;
    
    return {
      data: {
        fatigue: { value: fatigue, confidence: confidence * 0.9 },
        attention: { value: attention, confidence: confidence * 0.85 },
        stressCognitiveLoad: { value: stressCognitiveLoad, confidence: confidence * 0.85 },
        alertness: { value: alertness, confidence: confidence * 0.9 },
        cognitiveReserve: { value: cognitiveReserve, confidence: confidence * 0.8 },
      },
      confidence,
      uncertainty: 1 - confidence,
      metadata: {
        processingTimeMs,
        signalQuality: input.sqiGlobal,
        suppressed: confidence < nodeConfidenceThresholds.cognitive,
        suppressionReason: confidence < nodeConfidenceThresholds.cognitive 
          ? 'Insufficient facial-autonomic synchrony' 
          : undefined,
      },
    };
  }

  getRequiredInputs(): string[] {
    return ['blinkRate', 'blinkVariability', 'microExpressions', 'hrv', 'rr', 'hr', 'sqiGlobal'];
  }

  getConfidenceThreshold(): number {
    return nodeConfidenceThresholds.cognitive;
  }

  private computeFatigue(input: CognitiveInput): number {
    // Fatigue indicators:
    // - Increased blink rate and variability
    // - Reduced eye openness
    // - Lower HRV
    // - Irregular breathing
    
    let fatigue = 50; // Neutral baseline
    
    // Blink rate contribution (15-20 normal, higher = more fatigue)
    const blinkEffect = (input.blinkRate - 17) * 2;
    fatigue += blinkEffect;
    
    // Blink variability (higher = more fatigue)
    fatigue += input.blinkVariability * 10;
    
    // Eye openness (lower = more fatigue)
    fatigue += (1 - input.microExpressions.eyeOpenness) * 20;
    
    // HRV contribution (lower RMSSD = more fatigue)
    const hrvEffect = (50 - Math.min(input.hrv.rmssd, 100)) * 0.3;
    fatigue += hrvEffect;
    
    // Breathing irregularity
    const rrVariation = Math.abs(input.rr - 15) / 5;
    fatigue += rrVariation * 5;
    
    return clamp(0, 100, Math.round(fatigue));
  }

  private computeAttention(input: CognitiveInput): number {
    // Attention indicators:
    // - Stable blink rate
    // - High eye openness
    // - Focused brow position
    // - Stable HR
    
    let attention = 50; // Neutral baseline
    
    // Lower blink variability = better attention
    attention += (1 - input.blinkVariability) * 20;
    
    // Higher eye openness = better attention
    attention += input.microExpressions.eyeOpenness * 25;
    
    // Moderate brow position (engaged but not stressed)
    const idealBrowPosition = 0.5;
    const browEffect = 1 - Math.abs(input.microExpressions.browPosition - idealBrowPosition) * 2;
    attention += browEffect * 15;
    
    // Stable HRV = better attention
    const hrvStability = Math.min(input.hrv.rmssd, 80) / 80;
    attention += hrvStability * 15;
    
    // Balanced LF/HF = focused attention
    const lfHfBalance = 1 - Math.abs(input.hrv.lfHf - 1.2) / 2;
    attention += lfHfBalance * 10;
    
    return clamp(0, 100, Math.round(attention));
  }

  private computeStressCognitiveLoad(input: CognitiveInput): number {
    // Stress/cognitive load indicators:
    // - High LF/HF ratio (sympathetic activation)
    // - Elevated HR
    // - Tense mouth
    // - Raised brow
    
    let stressLoad = 30; // Baseline
    
    // LF/HF ratio (higher = more stress)
    const lfHfEffect = (input.hrv.lfHf - 1.0) * 15;
    stressLoad += lfHfEffect;
    
    // HR elevation
    const hrEffect = (input.hr - 70) * 0.5;
    stressLoad += hrEffect;
    
    // Mouth tension
    stressLoad += input.microExpressions.mouthTension * 20;
    
    // Brow position (raised = stressed/worried)
    const browStress = Math.max(0, input.microExpressions.browPosition - 0.5) * 30;
    stressLoad += browStress;
    
    // Lower HRV = higher stress
    const hrvEffect = (60 - Math.min(input.hrv.rmssd, 100)) * 0.3;
    stressLoad += hrvEffect;
    
    return clamp(0, 100, Math.round(stressLoad));
  }

  private computeAlertness(input: CognitiveInput): number {
    // Alertness = inverse of fatigue with attention component
    const fatigueLevel = this.computeFatigue(input);
    const attentionLevel = this.computeAttention(input);
    
    // Alertness weighted more on fatigue
    let alertness = 100 - fatigueLevel * 0.6 + attentionLevel * 0.4;
    
    // Eye openness is key indicator
    alertness = alertness * 0.7 + input.microExpressions.eyeOpenness * 100 * 0.3;
    
    return clamp(0, 100, Math.round(alertness));
  }

  private computeCognitiveReserve(fatigue: number, attention: number, alertness: number): number {
    // Cognitive reserve = capacity for sustained cognitive performance
    // Based on current state vs. optimal state
    
    const optimalFatigue = 20;
    const optimalAttention = 80;
    const optimalAlertness = 85;
    
    const fatigueReserve = Math.max(0, optimalFatigue - fatigue + 50) / 70;
    const attentionReserve = attention / optimalAttention;
    const alertnessReserve = alertness / optimalAlertness;
    
    const reserve = (fatigueReserve * 0.4 + attentionReserve * 0.3 + alertnessReserve * 0.3) * 100;
    
    return clamp(0, 100, Math.round(reserve));
  }

  private computeFacialAutonomicSynchrony(input: CognitiveInput): number {
    // Check if facial indicators match autonomic signals
    // High synchrony = more reliable cognitive assessment
    
    let synchrony = 0.5;
    
    // Eye openness should inversely correlate with LF/HF (stress)
    const eyeStressSync = 1 - Math.abs(input.microExpressions.eyeOpenness - (1 - input.hrv.lfHf / 3));
    synchrony += eyeStressSync * 0.2;
    
    // Blink rate should correlate with fatigue from HRV
    const hrvFatigue = (60 - Math.min(input.hrv.rmssd, 100)) / 60;
    const blinkFatigue = (input.blinkRate - 15) / 15;
    const blinkHrvSync = 1 - Math.abs(hrvFatigue - blinkFatigue);
    synchrony += blinkHrvSync * 0.15;
    
    // Mouth tension should correlate with stress from LF/HF
    const lfHfStress = (input.hrv.lfHf - 1) / 2;
    const mouthStressSync = 1 - Math.abs(input.microExpressions.mouthTension - lfHfStress);
    synchrony += mouthStressSync * 0.15;
    
    return clamp(0, 1, synchrony);
  }

  private checkCognitiveConsistency(fatigue: number, attention: number, alertness: number): number {
    // Fatigue and alertness should be inversely related
    const fatigueAlertConsistency = fatigue + alertness < 150 && fatigue + alertness > 50 ? 1 : 0.5;
    
    // High fatigue should reduce attention
    const fatigueAttentionConsistency = 
      (fatigue > 60 && attention < 60) || (fatigue < 40 && attention > 40) ? 1 : 0.7;
    
    return (fatigueAlertConsistency + fatigueAttentionConsistency) / 2;
  }
}
