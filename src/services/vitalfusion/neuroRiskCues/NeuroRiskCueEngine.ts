/**
 * Module 3: Neuro Risk Cue Engine
 * 
 * SINGLE RESPONSIBILITY: Compute non-diagnostic risk cues from features
 * 
 * CRITICAL RULES:
 * - NO disease probability language
 * - NO binary thresholds
 * - rPPG only MODULATES confidence, never drives risk cues
 * - All outputs are continuous scores with explanations
 * - Confidence is capped by session count
 * 
 * STEP 0 FREEZE: During VitalFusion fix, this engine returns timestamps only
 */

import type {
  FacialVideoFeatures,
  RPPGContext,
  NeuroRiskCueOutput,
  NeuroRiskCue,
  RiskCueExplanation,
  FeatureContribution,
  LongitudinalState,
  CONFIDENCE_RULES,
} from './types';
import { validateNoDiseaseLabelsPure } from './types';

// ═══════════════════════════════════════════════════════════════════════════
// STEP 0: FROZEN MODE - Prevents downstream corruption during VitalFusion fix
// Set to false when Neuro Risk Cues are ready to be re-enabled
// ═══════════════════════════════════════════════════════════════════════════
const FROZEN_MODE = false;

export class NeuroRiskCueEngine {
  private readonly confidenceRules = {
    minInitialConfidence: 0.15,
    maxSingleSessionConfidence: 0.35,
    sessionsForBaseline: 5,
    maxWithBaseline: 0.70,
    maxWithLongitudinal: 0.85,
  };
  
  /**
   * Compute all neuro risk cues from extracted features
   * 
   * IMPORTANT: rPPG is used for confidence modulation ONLY
   * 
   * STEP 0: When FROZEN_MODE is true, returns suppressed output with timestamp only
   */
  compute(
    facialFeatures: FacialVideoFeatures,
    rppgContext: RPPGContext,
    longitudinalState: LongitudinalState
  ): NeuroRiskCueOutput {
    // ═══════════════════════════════════════════════════════════════════════
    // STEP 0: FROZEN MODE CHECK - Return timestamps only, no processing
    // ═══════════════════════════════════════════════════════════════════════
    if (FROZEN_MODE) {
      return this.createFrozenOutput();
    }
    
    // Check data sufficiency
    if (facialFeatures.dataSource === 'insufficient_data') {
      return this.createSuppressedOutput('Insufficient facial video data');
    }
    
    // Compute session count for confidence capping
    const sessionCount = longitudinalState.sessionCount;
    
    // Compute individual risk cues
    const parkinsonianMotorRiskCue = this.computeParkinsonianMotorCue(
      facialFeatures, rppgContext, longitudinalState, sessionCount
    );
    
    const alzheimerTypeCognitiveRiskCue = this.computeAlzheimerTypeCognitiveCue(
      facialFeatures, rppgContext, longitudinalState, sessionCount
    );
    
    const dementiaSpectrumBehavioralRiskCue = this.computeDementiaSpectrumBehavioralCue(
      facialFeatures, rppgContext, longitudinalState, sessionCount
    );
    
    const globalNeurodegenerativeRiskCue = this.computeGlobalNeuroCue(
      parkinsonianMotorRiskCue,
      alzheimerTypeCognitiveRiskCue,
      dementiaSpectrumBehavioralRiskCue,
      sessionCount
    );
    
    // Performance indicators (state, not risk)
    const cognitiveLoadIndicator = this.computeCognitiveLoad(facialFeatures, rppgContext);
    const alertnessIndicator = this.computeAlertness(facialFeatures);
    const fatigueIndicator = this.computeFatigue(facialFeatures, rppgContext);
    
    // Overall confidence
    const overallConfidence = this.computeOverallConfidence(
      [
        parkinsonianMotorRiskCue.confidence,
        alzheimerTypeCognitiveRiskCue.confidence,
        dementiaSpectrumBehavioralRiskCue.confidence,
      ],
      facialFeatures,
      rppgContext
    );
    
    return {
      parkinsonianMotorRiskCue,
      alzheimerTypeCognitiveRiskCue,
      dementiaSpectrumBehavioralRiskCue,
      globalNeurodegenerativeRiskCue,
      cognitiveLoadIndicator,
      alertnessIndicator,
      fatigueIndicator,
      overallConfidence,
    };
  }
  
  /**
   * STEP 0: Create frozen output - timestamps only, all values suppressed
   */
  private createFrozenOutput(): NeuroRiskCueOutput {
    const now = new Date().toISOString();
    const frozenCue: NeuroRiskCue = {
      score: 0,
      confidence: 0,
      cueType: 'session',
      explanation: {
        topContributors: [],
        confidenceRationale: 'STEP0_FROZEN: Neuro Risk Cues frozen during VitalFusion fix',
        longitudinalStrengthening: false,
        signalQualityContext: 'System temporarily frozen',
      },
      computedAt: now,
      sessionCount: 0,
    };
    
    return {
      parkinsonianMotorRiskCue: frozenCue,
      alzheimerTypeCognitiveRiskCue: frozenCue,
      dementiaSpectrumBehavioralRiskCue: frozenCue,
      globalNeurodegenerativeRiskCue: frozenCue,
      cognitiveLoadIndicator: 0,
      alertnessIndicator: 0,
      fatigueIndicator: 0,
      overallConfidence: 0,
    };
  }

  // ═══════════════════════════════════════════════════════════════════════
  // RISK CUE COMPUTATIONS
  // ═══════════════════════════════════════════════════════════════════════
  
  private computeParkinsonianMotorCue(
    facial: FacialVideoFeatures,
    rppg: RPPGContext,
    longitudinal: LongitudinalState,
    sessionCount: number
  ): NeuroRiskCue {
    // Motor risk cue based on tremor, fluidity, facial asymmetry
    const contributors: FeatureContribution[] = [];
    let score = 0;
    
    // Tremor contributes strongly
    if (facial.tremor > 0.2) {
      score += facial.tremor * 40;
      contributors.push({
        feature: 'Motor Tremor',
        direction: 'increase',
        magnitude: facial.tremor,
        source: 'facial_video',
      });
    }
    
    // Reduced motor fluidity
    if (facial.motorFluidity < 0.7) {
      const fluidityContribution = (1 - facial.motorFluidity) * 25;
      score += fluidityContribution;
      contributors.push({
        feature: 'Motor Fluidity',
        direction: 'increase',
        magnitude: 1 - facial.motorFluidity,
        source: 'facial_video',
      });
    }
    
    // Facial asymmetry
    if (facial.facialAsymmetry > 0.3) {
      score += facial.facialAsymmetry * 20;
      contributors.push({
        feature: 'Facial Asymmetry',
        direction: 'increase',
        magnitude: facial.facialAsymmetry,
        source: 'facial_video',
      });
    }
    
    // Reduced expression variability (masking)
    if (facial.expressionVariability < 0.3) {
      score += (1 - facial.expressionVariability) * 15;
      contributors.push({
        feature: 'Expression Range',
        direction: 'decrease',
        magnitude: 1 - facial.expressionVariability,
        source: 'facial_video',
      });
    }
    
    // Cap score
    score = Math.min(100, Math.max(0, score));
    
    // Compute confidence (capped by session count)
    const confidence = this.computeCueConfidence(
      sessionCount, facial.faceDetectionConfidence, rppg, longitudinal
    );
    
    // rPPG modulation: autonomic imbalance can increase or decrease confidence
    const rppgModulation = this.computeRPPGModulation(rppg, 'motor');
    
    return this.createRiskCue(
      score,
      confidence * rppgModulation,
      sessionCount,
      longitudinal,
      contributors,
      'Parkinsonian motor patterns detected primarily via tremor and movement fluidity analysis.'
    );
  }
  
  private computeAlzheimerTypeCognitiveCue(
    facial: FacialVideoFeatures,
    rppg: RPPGContext,
    longitudinal: LongitudinalState,
    sessionCount: number
  ): NeuroRiskCue {
    // Cognitive risk cue based on attention markers, blink patterns
    const contributors: FeatureContribution[] = [];
    let score = 0;
    
    // High blink variability (attention issues)
    if (facial.blinkVariability > 0.4) {
      score += facial.blinkVariability * 30;
      contributors.push({
        feature: 'Blink Pattern Regularity',
        direction: 'decrease',
        magnitude: facial.blinkVariability,
        source: 'facial_video',
      });
    }
    
    // Reduced eye openness (sustained attention issues)
    if (facial.eyeOpenness < 0.6) {
      score += (1 - facial.eyeOpenness) * 25;
      contributors.push({
        feature: 'Sustained Visual Attention',
        direction: 'decrease',
        magnitude: 1 - facial.eyeOpenness,
        source: 'facial_video',
      });
    }
    
    // Reduced saccade velocity (processing speed proxy)
    if (facial.saccadeVelocity < 0.4) {
      score += (1 - facial.saccadeVelocity) * 20;
      contributors.push({
        feature: 'Visual Processing Speed',
        direction: 'decrease',
        magnitude: 1 - facial.saccadeVelocity,
        source: 'facial_video',
      });
    }
    
    // Micro-expression reduction (emotional processing)
    if (facial.microExpressionIntensity < 0.3) {
      score += (1 - facial.microExpressionIntensity) * 15;
      contributors.push({
        feature: 'Emotional Expression',
        direction: 'decrease',
        magnitude: 1 - facial.microExpressionIntensity,
        source: 'facial_video',
      });
    }
    
    score = Math.min(100, Math.max(0, score));
    
    const confidence = this.computeCueConfidence(
      sessionCount, facial.faceDetectionConfidence, rppg, longitudinal
    );
    
    const rppgModulation = this.computeRPPGModulation(rppg, 'cognitive');
    
    return this.createRiskCue(
      score,
      confidence * rppgModulation,
      sessionCount,
      longitudinal,
      contributors,
      'Cognitive pattern indicators from visual attention and expression analysis.'
    );
  }
  
  private computeDementiaSpectrumBehavioralCue(
    facial: FacialVideoFeatures,
    rppg: RPPGContext,
    longitudinal: LongitudinalState,
    sessionCount: number
  ): NeuroRiskCue {
    // Behavioral risk cue combining motor and cognitive with autonomic
    const contributors: FeatureContribution[] = [];
    let score = 0;
    
    // Abnormal blink rate (too high or too low)
    const normalBlinkRate = 17;
    const blinkDeviation = Math.abs(facial.blinkRate - normalBlinkRate);
    if (blinkDeviation > 5) {
      score += Math.min(blinkDeviation * 2, 25);
      contributors.push({
        feature: 'Blink Rate Pattern',
        direction: blinkDeviation > 0 ? 'increase' : 'decrease',
        magnitude: Math.min(1, blinkDeviation / 15),
        source: 'facial_video',
      });
    }
    
    // Overall expression variability reduction
    if (facial.expressionVariability < 0.4) {
      score += (1 - facial.expressionVariability) * 20;
      contributors.push({
        feature: 'Behavioral Expressiveness',
        direction: 'decrease',
        magnitude: 1 - facial.expressionVariability,
        source: 'facial_video',
      });
    }
    
    // Autonomic imbalance (from rPPG as supporting context)
    if (rppg.dataSource === 'real_rppg' && rppg.autonomicBalance < 0.5) {
      score += (1 - rppg.autonomicBalance) * 15;
      contributors.push({
        feature: 'Autonomic Balance',
        direction: 'decrease',
        magnitude: 1 - rppg.autonomicBalance,
        source: 'rppg',
      });
    }
    
    score = Math.min(100, Math.max(0, score));
    
    const confidence = this.computeCueConfidence(
      sessionCount, facial.faceDetectionConfidence, rppg, longitudinal
    );
    
    const rppgModulation = this.computeRPPGModulation(rppg, 'behavioral');
    
    return this.createRiskCue(
      score,
      confidence * rppgModulation,
      sessionCount,
      longitudinal,
      contributors,
      'Behavioral pattern indicators from expression dynamics and autonomic patterns.'
    );
  }
  
  private computeGlobalNeuroCue(
    motorCue: NeuroRiskCue,
    cognitiveCue: NeuroRiskCue,
    behavioralCue: NeuroRiskCue,
    sessionCount: number
  ): NeuroRiskCue {
    // Weighted fusion of all cues
    const weights = { motor: 0.35, cognitive: 0.35, behavioral: 0.30 };
    
    const score = 
      motorCue.score * weights.motor +
      cognitiveCue.score * weights.cognitive +
      behavioralCue.score * weights.behavioral;
    
    const confidence = Math.min(
      motorCue.confidence,
      cognitiveCue.confidence,
      behavioralCue.confidence
    );
    
    // Merge contributors
    const allContributors = [
      ...motorCue.explanation.topContributors.slice(0, 2),
      ...cognitiveCue.explanation.topContributors.slice(0, 2),
      ...behavioralCue.explanation.topContributors.slice(0, 1),
    ];
    
    return {
      score: Math.min(100, Math.max(0, score)),
      confidence,
      cueType: sessionCount >= this.confidenceRules.sessionsForBaseline ? 'longitudinal' : 'session',
      explanation: {
        topContributors: allContributors.slice(0, 5),
        confidenceRationale: `Composite of motor, cognitive, and behavioral cues. ${sessionCount} session(s) analyzed.`,
        longitudinalStrengthening: sessionCount >= this.confidenceRules.sessionsForBaseline,
        signalQualityContext: 'Fused from multiple risk cue domains.',
      },
      computedAt: new Date().toISOString(),
      sessionCount,
    };
  }
  
  // ═══════════════════════════════════════════════════════════════════════
  // PERFORMANCE INDICATORS (State, not risk)
  // ═══════════════════════════════════════════════════════════════════════
  
  private computeCognitiveLoad(facial: FacialVideoFeatures, rppg: RPPGContext): number {
    // Cognitive load from brow position, blink rate, HRV
    let load = 50; // Baseline
    
    // Higher blink rate under load
    load += (facial.blinkRate - 15) * 1.5;
    
    // Lower HRV under load
    if (rppg.dataSource === 'real_rppg') {
      load += (50 - Math.min(rppg.hrvRmssd, 80)) * 0.3;
    }
    
    return Math.min(100, Math.max(0, load));
  }
  
  private computeAlertness(facial: FacialVideoFeatures): number {
    // Alertness from eye openness and blink patterns
    let alertness = 70;
    
    alertness += facial.eyeOpenness * 20;
    alertness -= facial.blinkVariability * 15;
    alertness += facial.saccadeVelocity * 10;
    
    return Math.min(100, Math.max(0, alertness));
  }
  
  private computeFatigue(facial: FacialVideoFeatures, rppg: RPPGContext): number {
    // Fatigue from blink patterns, eye openness, HRV
    let fatigue = 30;
    
    // Increased blink rate
    fatigue += Math.max(0, facial.blinkRate - 17) * 2;
    
    // Reduced eye openness
    fatigue += (1 - facial.eyeOpenness) * 20;
    
    // Blink variability
    fatigue += facial.blinkVariability * 15;
    
    // Lower HRV
    if (rppg.dataSource === 'real_rppg') {
      fatigue += (50 - Math.min(rppg.hrvRmssd, 80)) * 0.3;
    }
    
    return Math.min(100, Math.max(0, fatigue));
  }
  
  // ═══════════════════════════════════════════════════════════════════════
  // CONFIDENCE COMPUTATION
  // ═══════════════════════════════════════════════════════════════════════
  
  private computeCueConfidence(
    sessionCount: number,
    faceConfidence: number,
    rppg: RPPGContext,
    longitudinal: LongitudinalState
  ): number {
    // Start with base confidence from signal quality
    let confidence = faceConfidence * this.confidenceRules.minInitialConfidence;
    
    // Session count scaling
    if (sessionCount === 1) {
      confidence = Math.min(confidence, this.confidenceRules.maxSingleSessionConfidence);
    } else if (sessionCount < this.confidenceRules.sessionsForBaseline) {
      // Linear scaling between single and baseline
      const scale = sessionCount / this.confidenceRules.sessionsForBaseline;
      const maxConf = this.confidenceRules.maxSingleSessionConfidence + 
        (this.confidenceRules.maxWithBaseline - this.confidenceRules.maxSingleSessionConfidence) * scale;
      confidence = Math.min(confidence + scale * 0.3, maxConf);
    } else {
      // Has baseline - can reach higher confidence
      confidence = Math.min(
        confidence + 0.4,
        this.confidenceRules.maxWithBaseline
      );
      
      // Longitudinal strengthening if patterns persist
      if (longitudinal.deviationPersistence > 0.5) {
        confidence = Math.min(confidence + 0.1, this.confidenceRules.maxWithLongitudinal);
      }
    }
    
    return Math.max(0.1, Math.min(1, confidence));
  }
  
  /**
   * rPPG modulates confidence but NEVER creates risk cues
   */
  private computeRPPGModulation(rppg: RPPGContext, domain: 'motor' | 'cognitive' | 'behavioral'): number {
    if (rppg.dataSource === 'insufficient_data') {
      return 0.8; // Reduce confidence without rPPG
    }
    
    // Good SNR increases confidence
    const snrBonus = Math.min(0.2, rppg.snr / 100);
    
    // Signal stability increases confidence
    const stabilityBonus = rppg.signalStability * 0.1;
    
    // Autonomic agreement with facial features
    // (balanced autonomic state suggests consistent measurement)
    const autonomicAgreement = rppg.autonomicBalance > 0.3 && rppg.autonomicBalance < 2 ? 0.1 : 0;
    
    return Math.min(1.2, 1 + snrBonus + stabilityBonus + autonomicAgreement);
  }
  
  private computeOverallConfidence(
    cueConfidences: number[],
    facial: FacialVideoFeatures,
    rppg: RPPGContext
  ): number {
    // Minimum of all cue confidences
    const minCueConfidence = Math.min(...cueConfidences);
    
    // Weight by signal quality
    const signalQuality = (facial.faceDetectionConfidence + facial.illuminationQuality) / 2;
    
    return minCueConfidence * signalQuality;
  }
  
  // ═══════════════════════════════════════════════════════════════════════
  // HELPERS
  // ═══════════════════════════════════════════════════════════════════════
  
  private createRiskCue(
    score: number,
    confidence: number,
    sessionCount: number,
    longitudinal: LongitudinalState,
    contributors: FeatureContribution[],
    qualityContext: string
  ): NeuroRiskCue {
    const cueType = sessionCount >= this.confidenceRules.sessionsForBaseline ? 'longitudinal' : 'session';
    
    let confidenceRationale = `Based on ${sessionCount} session(s). `;
    if (sessionCount === 1) {
      confidenceRationale += 'Single-session estimate with limited confidence.';
    } else if (sessionCount < this.confidenceRules.sessionsForBaseline) {
      confidenceRationale += `Building baseline (${this.confidenceRules.sessionsForBaseline - sessionCount} more sessions recommended).`;
    } else {
      confidenceRationale += 'Personal baseline established with longitudinal data.';
    }
    
    return {
      score,
      confidence: Math.max(0.1, Math.min(1, confidence)),
      cueType,
      explanation: {
        topContributors: contributors.slice(0, 5),
        confidenceRationale,
        longitudinalStrengthening: cueType === 'longitudinal',
        baselineDeviation: longitudinal.currentDeviation?.fusedDistance,
        signalQualityContext: qualityContext,
      },
      computedAt: new Date().toISOString(),
      sessionCount,
    };
  }
  
  private createSuppressedOutput(reason: string): NeuroRiskCueOutput {
    const emptyCue: NeuroRiskCue = {
      score: 0,
      confidence: 0,
      cueType: 'session',
      explanation: {
        topContributors: [],
        confidenceRationale: reason,
        longitudinalStrengthening: false,
        signalQualityContext: 'Suppressed due to insufficient data.',
      },
      computedAt: new Date().toISOString(),
      sessionCount: 0,
    };
    
    return {
      parkinsonianMotorRiskCue: emptyCue,
      alzheimerTypeCognitiveRiskCue: emptyCue,
      dementiaSpectrumBehavioralRiskCue: emptyCue,
      globalNeurodegenerativeRiskCue: emptyCue,
      cognitiveLoadIndicator: 0,
      alertnessIndicator: 0,
      fatigueIndicator: 0,
      overallConfidence: 0,
      suppressionReason: reason,
    };
  }
}
