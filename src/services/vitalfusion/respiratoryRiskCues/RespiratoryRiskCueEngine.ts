/**
 * Respiratory Risk Cue Engine
 * 
 * SINGLE RESPONSIBILITY: Compute non-diagnostic respiratory risk cues from respiratory dynamics
 * 
 * CRITICAL RULES:
 * - Respiratory cues are CONTEXTUAL ONLY
 * - They NEVER independently generate neuro risk cues
 * - They reinforce or contextualize other signals
 * - All outputs are continuous scores with explanations
 * - Confidence is capped by session count
 * 
 * STEP 0 FREEZE: During VitalFusion fix, this engine returns timestamps only
 */

import type {
  RespiratoryRiskCue,
  RespiratoryRiskCueOutput,
  RespiratoryRiskCueExplanation,
  RespiratoryFeatureContribution,
  RespiratoryLongitudinalState,
} from './types';
import { RESPIRATORY_CONFIDENCE_RULES } from './types';
import type { RespiratoryDynamicsResult } from '../respiratory/types';

// ═══════════════════════════════════════════════════════════════════════════
// STEP 0: FROZEN MODE - Prevents downstream corruption during VitalFusion fix
// Set to false when Respiratory Risk Cues are ready to be re-enabled
// ═══════════════════════════════════════════════════════════════════════════
const FROZEN_MODE = false;

export class RespiratoryRiskCueEngine {
  /**
   * Compute all respiratory risk cues from respiratory dynamics
   * 
   * STEP 0: When FROZEN_MODE is true, returns suppressed output with timestamp only
   */
  compute(
    respiratoryResult: RespiratoryDynamicsResult | null,
    longitudinalState: RespiratoryLongitudinalState
  ): RespiratoryRiskCueOutput {
    // ═══════════════════════════════════════════════════════════════════════
    // STEP 0: FROZEN MODE CHECK - Return timestamps only, no processing
    // ═══════════════════════════════════════════════════════════════════════
    if (FROZEN_MODE) {
      return this.createFrozenOutput();
    }
    
    // Check data sufficiency
    if (!respiratoryResult || respiratoryResult.rrConfidence < 0.3) {
      return this.createSuppressedOutput('Insufficient respiratory data for cue computation');
    }
    
    const sessionCount = longitudinalState.sessionCount;
    
    // Compute individual risk cues
    const respiratoryStabilityRiskCue = this.computeStabilityCue(
      respiratoryResult, longitudinalState, sessionCount
    );
    
    const autonomicFlexibilityRiskCue = this.computeFlexibilityCue(
      respiratoryResult, longitudinalState, sessionCount
    );
    
    const respiratoryStressLoadRiskCue = this.computeStressLoadCue(
      respiratoryResult, longitudinalState, sessionCount
    );
    
    const physiologicalResilienceRiskCue = this.computeResilienceCue(
      respiratoryResult, longitudinalState, sessionCount
    );
    
    const globalRespiratoryRiskCue = this.computeGlobalCue(
      respiratoryStabilityRiskCue,
      autonomicFlexibilityRiskCue,
      respiratoryStressLoadRiskCue,
      physiologicalResilienceRiskCue,
      sessionCount
    );
    
    const overallConfidence = Math.min(
      respiratoryStabilityRiskCue.confidence,
      autonomicFlexibilityRiskCue.confidence,
      respiratoryStressLoadRiskCue.confidence,
      physiologicalResilienceRiskCue.confidence
    );
    
    return {
      respiratoryStabilityRiskCue,
      autonomicFlexibilityRiskCue,
      respiratoryStressLoadRiskCue,
      physiologicalResilienceRiskCue,
      globalRespiratoryRiskCue,
      overallConfidence,
    };
  }
  
  /**
   * STEP 0: Create frozen output - timestamps only, all values suppressed
   */
  private createFrozenOutput(): RespiratoryRiskCueOutput {
    const now = new Date().toISOString();
    const frozenCue: RespiratoryRiskCue = {
      score: 0,
      confidence: 0,
      cueType: 'session',
      explanation: {
        topContributors: [],
        confidenceRationale: 'STEP0_FROZEN: Respiratory Risk Cues frozen during VitalFusion fix',
        longitudinalStrengthening: false,
        signalQualityContext: 'System temporarily frozen',
      },
      computedAt: now,
      sessionCount: 0,
    };
    
    return {
      respiratoryStabilityRiskCue: frozenCue,
      autonomicFlexibilityRiskCue: frozenCue,
      respiratoryStressLoadRiskCue: frozenCue,
      physiologicalResilienceRiskCue: frozenCue,
      globalRespiratoryRiskCue: frozenCue,
      overallConfidence: 0,
    };
  }
  
  // ═══════════════════════════════════════════════════════════════════════
  // INDIVIDUAL CUE COMPUTATIONS
  // ═══════════════════════════════════════════════════════════════════════
  
  private computeStabilityCue(
    resp: RespiratoryDynamicsResult,
    longitudinal: RespiratoryLongitudinalState,
    sessionCount: number
  ): RespiratoryRiskCue {
    const contributors: RespiratoryFeatureContribution[] = [];
    let score = 0;
    
    // Breath variability contributes to instability
    if (resp.breathVariability > 0.3) {
      score += resp.breathVariability * 35;
      contributors.push({
        feature: 'Breath Variability',
        direction: 'increase',
        magnitude: resp.breathVariability,
        source: 'respiratory',
      });
    }
    
    // Rhythm instability
    if (resp.rhythmStability < 0.7) {
      score += (1 - resp.rhythmStability) * 30;
      contributors.push({
        feature: 'Rhythm Regularity',
        direction: 'decrease',
        magnitude: 1 - resp.rhythmStability,
        source: 'respiratory',
      });
    }
    
    // Temporal instability
    if (resp.temporalStability < 0.7) {
      score += (1 - resp.temporalStability) * 20;
      contributors.push({
        feature: 'Temporal Consistency',
        direction: 'decrease',
        magnitude: 1 - resp.temporalStability,
        source: 'respiratory',
      });
    }
    
    score = Math.min(100, Math.max(0, score));
    
    const confidence = this.computeConfidence(
      sessionCount, resp.rrConfidence, longitudinal
    );
    
    return this.createRiskCue(
      score, confidence, sessionCount, longitudinal, contributors,
      'Breathing pattern stability assessment from rhythm and variability analysis.'
    );
  }
  
  private computeFlexibilityCue(
    resp: RespiratoryDynamicsResult,
    longitudinal: RespiratoryLongitudinalState,
    sessionCount: number
  ): RespiratoryRiskCue {
    const contributors: RespiratoryFeatureContribution[] = [];
    let score = 0;
    
    // Poor cardiopulmonary coherence indicates reduced flexibility
    if (resp.cardiopulmonaryCoherence < 0.6) {
      score += (1 - resp.cardiopulmonaryCoherence) * 45;
      contributors.push({
        feature: 'Cardiopulmonary Coherence',
        direction: 'decrease',
        magnitude: 1 - resp.cardiopulmonaryCoherence,
        source: 'cardiopulmonary',
      });
    }
    
    // Poor circadian alignment
    if (resp.circadianAlignment < 0.6) {
      score += (1 - resp.circadianAlignment) * 25;
      contributors.push({
        feature: 'Circadian Adaptation',
        direction: 'decrease',
        magnitude: 1 - resp.circadianAlignment,
        source: 'autonomic',
      });
    }
    
    score = Math.min(100, Math.max(0, score));
    
    const confidence = this.computeConfidence(
      sessionCount, resp.rrConfidence, longitudinal
    );
    
    return this.createRiskCue(
      score, confidence, sessionCount, longitudinal, contributors,
      'Autonomic adaptability from heart-lung coupling and circadian alignment.'
    );
  }
  
  private computeStressLoadCue(
    resp: RespiratoryDynamicsResult,
    longitudinal: RespiratoryLongitudinalState,
    sessionCount: number
  ): RespiratoryRiskCue {
    const contributors: RespiratoryFeatureContribution[] = [];
    let score = 0;
    
    // High effort index indicates stress
    if (resp.effortIndex > 0.4) {
      score += (resp.effortIndex - 0.3) * 50;
      contributors.push({
        feature: 'Breathing Effort',
        direction: 'increase',
        magnitude: resp.effortIndex,
        source: 'respiratory',
      });
    }
    
    // Effort classification
    if (resp.effortClassification === 'elevated') {
      score += 25;
      contributors.push({
        feature: 'Effort Level',
        direction: 'increase',
        magnitude: 0.8,
        source: 'respiratory',
      });
    } else if (resp.effortClassification === 'shallow') {
      score += 10;
      contributors.push({
        feature: 'Effort Level',
        direction: 'decrease',
        magnitude: 0.4,
        source: 'respiratory',
      });
    }
    
    // High breath variability under stress
    if (resp.breathVariability > 0.4) {
      score += (resp.breathVariability - 0.3) * 20;
    }
    
    score = Math.min(100, Math.max(0, score));
    
    const confidence = this.computeConfidence(
      sessionCount, resp.rrConfidence, longitudinal
    );
    
    return this.createRiskCue(
      score, confidence, sessionCount, longitudinal, contributors,
      'Stress-associated breathing patterns from effort and variability analysis.'
    );
  }
  
  private computeResilienceCue(
    resp: RespiratoryDynamicsResult,
    longitudinal: RespiratoryLongitudinalState,
    sessionCount: number
  ): RespiratoryRiskCue {
    const contributors: RespiratoryFeatureContribution[] = [];
    let score = 0;
    
    // Poor temporal stability indicates poor recovery
    if (resp.temporalStability < 0.7) {
      score += (1 - resp.temporalStability) * 35;
      contributors.push({
        feature: 'Recovery Pattern',
        direction: 'decrease',
        magnitude: 1 - resp.temporalStability,
        source: 'respiratory',
      });
    }
    
    // Poor circadian alignment affects resilience
    if (resp.circadianAlignment < 0.6) {
      score += (1 - resp.circadianAlignment) * 30;
      contributors.push({
        feature: 'Circadian Recovery',
        direction: 'decrease',
        magnitude: 1 - resp.circadianAlignment,
        source: 'autonomic',
      });
    }
    
    // Cardiopulmonary coherence supports resilience
    if (resp.cardiopulmonaryCoherence < 0.6) {
      score += (1 - resp.cardiopulmonaryCoherence) * 20;
      contributors.push({
        feature: 'System Coherence',
        direction: 'decrease',
        magnitude: 1 - resp.cardiopulmonaryCoherence,
        source: 'cardiopulmonary',
      });
    }
    
    score = Math.min(100, Math.max(0, score));
    
    const confidence = this.computeConfidence(
      sessionCount, resp.rrConfidence, longitudinal
    );
    
    return this.createRiskCue(
      score, confidence, sessionCount, longitudinal, contributors,
      'Physiological recovery capacity from temporal patterns and coherence.'
    );
  }
  
  private computeGlobalCue(
    stabilityCue: RespiratoryRiskCue,
    flexibilityCue: RespiratoryRiskCue,
    stressLoadCue: RespiratoryRiskCue,
    resilienceCue: RespiratoryRiskCue,
    sessionCount: number
  ): RespiratoryRiskCue {
    const weights = { stability: 0.30, flexibility: 0.25, stressLoad: 0.25, resilience: 0.20 };
    
    const score = 
      stabilityCue.score * weights.stability +
      flexibilityCue.score * weights.flexibility +
      stressLoadCue.score * weights.stressLoad +
      resilienceCue.score * weights.resilience;
    
    const confidence = Math.min(
      stabilityCue.confidence,
      flexibilityCue.confidence,
      stressLoadCue.confidence,
      resilienceCue.confidence
    );
    
    const allContributors = [
      ...stabilityCue.explanation.topContributors.slice(0, 1),
      ...flexibilityCue.explanation.topContributors.slice(0, 1),
      ...stressLoadCue.explanation.topContributors.slice(0, 1),
      ...resilienceCue.explanation.topContributors.slice(0, 1),
    ];
    
    return {
      score: Math.min(100, Math.max(0, score)),
      confidence,
      cueType: sessionCount >= RESPIRATORY_CONFIDENCE_RULES.sessionsForBaseline ? 'longitudinal' : 'session',
      explanation: {
        topContributors: allContributors,
        confidenceRationale: `Composite of stability, flexibility, stress, and resilience cues. ${sessionCount} session(s) analyzed.`,
        longitudinalStrengthening: sessionCount >= RESPIRATORY_CONFIDENCE_RULES.sessionsForBaseline,
        signalQualityContext: 'Aggregated from multiple respiratory risk cue domains.',
      },
      computedAt: new Date().toISOString(),
      sessionCount,
    };
  }
  
  // ═══════════════════════════════════════════════════════════════════════
  // CONFIDENCE COMPUTATION
  // ═══════════════════════════════════════════════════════════════════════
  
  private computeConfidence(
    sessionCount: number,
    rrConfidence: number,
    longitudinal: RespiratoryLongitudinalState
  ): number {
    let confidence = rrConfidence * RESPIRATORY_CONFIDENCE_RULES.minInitialConfidence;
    
    if (sessionCount === 1) {
      confidence = Math.min(confidence + 0.1, RESPIRATORY_CONFIDENCE_RULES.maxSingleSessionConfidence);
    } else if (sessionCount < RESPIRATORY_CONFIDENCE_RULES.sessionsForBaseline) {
      const scale = sessionCount / RESPIRATORY_CONFIDENCE_RULES.sessionsForBaseline;
      const maxConf = RESPIRATORY_CONFIDENCE_RULES.maxSingleSessionConfidence + 
        (RESPIRATORY_CONFIDENCE_RULES.maxWithBaseline - RESPIRATORY_CONFIDENCE_RULES.maxSingleSessionConfidence) * scale;
      confidence = Math.min(confidence + scale * 0.25, maxConf);
    } else {
      confidence = Math.min(confidence + 0.35, RESPIRATORY_CONFIDENCE_RULES.maxWithBaseline);
      
      // Longitudinal strengthening
      if (longitudinal.trendConfidence > 0.5) {
        confidence = Math.min(confidence + 0.1, RESPIRATORY_CONFIDENCE_RULES.maxWithLongitudinal);
      }
    }
    
    return Math.max(0.1, Math.min(1, confidence));
  }
  
  // ═══════════════════════════════════════════════════════════════════════
  // HELPERS
  // ═══════════════════════════════════════════════════════════════════════
  
  private createRiskCue(
    score: number,
    confidence: number,
    sessionCount: number,
    longitudinal: RespiratoryLongitudinalState,
    contributors: RespiratoryFeatureContribution[],
    qualityContext: string
  ): RespiratoryRiskCue {
    const cueType = sessionCount >= RESPIRATORY_CONFIDENCE_RULES.sessionsForBaseline ? 'longitudinal' : 'session';
    
    let confidenceRationale = `Based on ${sessionCount} session(s). `;
    if (sessionCount === 1) {
      confidenceRationale += 'Single-session estimate with limited confidence.';
    } else if (sessionCount < RESPIRATORY_CONFIDENCE_RULES.sessionsForBaseline) {
      confidenceRationale += `${RESPIRATORY_CONFIDENCE_RULES.sessionsForBaseline - sessionCount} more sessions needed for baseline.`;
    } else {
      confidenceRationale += 'Personal baseline established. Longitudinal learning active.';
    }
    
    return {
      score,
      confidence: Math.max(0.1, Math.min(1, confidence)),
      cueType,
      explanation: {
        topContributors: contributors.slice(0, 3),
        confidenceRationale,
        longitudinalStrengthening: cueType === 'longitudinal',
        baselineDeviation: longitudinal.respiratoryBaseline ? undefined : undefined,
        signalQualityContext: qualityContext,
      },
      computedAt: new Date().toISOString(),
      sessionCount,
    };
  }
  
  private createSuppressedOutput(reason: string): RespiratoryRiskCueOutput {
    const emptyCue: RespiratoryRiskCue = {
      score: 0,
      confidence: 0,
      cueType: 'session',
      explanation: {
        topContributors: [],
        confidenceRationale: reason,
        longitudinalStrengthening: false,
        signalQualityContext: 'Insufficient data',
      },
      computedAt: new Date().toISOString(),
      sessionCount: 0,
    };
    
    return {
      respiratoryStabilityRiskCue: emptyCue,
      autonomicFlexibilityRiskCue: emptyCue,
      respiratoryStressLoadRiskCue: emptyCue,
      physiologicalResilienceRiskCue: emptyCue,
      globalRespiratoryRiskCue: emptyCue,
      overallConfidence: 0,
      suppressionReason: reason,
    };
  }
  
  /**
   * Compute respiratory correlation factor for neuro cue confidence modulation
   * This is used by the NeuroRiskCueEngine to modulate confidence
   * 
   * IMPORTANT: Respiratory NEVER creates neuro cues, only modulates confidence
   * 
   * @param respiratoryResult - Respiratory dynamics data
   * @param circadianContext - Optional circadian consistency context for contextualization
   */
  computeRespiratoryCorrelation(
    respiratoryResult: RespiratoryDynamicsResult | null,
    circadianContext?: { crossTimeConsistency?: boolean; isActive?: boolean } | null
  ): { modulation: number; context: 'positive' | 'negative' | 'neutral'; circadianNote?: string } {
    if (!respiratoryResult || respiratoryResult.rrConfidence < 0.3) {
      return { modulation: 1.0, context: 'neutral' };
    }
    
    // High coherence + stability = positive correlation (increase confidence)
    const positiveSignals = 
      (respiratoryResult.cardiopulmonaryCoherence > 0.7 ? 1 : 0) +
      (respiratoryResult.rhythmStability > 0.7 ? 1 : 0) +
      (respiratoryResult.temporalStability > 0.7 ? 1 : 0);
    
    // High effort + variability = stress context (reduce confidence)
    const stressSignals = 
      (respiratoryResult.effortIndex > 0.5 ? 1 : 0) +
      (respiratoryResult.breathVariability > 0.5 ? 1 : 0);
    
    let result: { modulation: number; context: 'positive' | 'negative' | 'neutral'; circadianNote?: string };
    
    if (positiveSignals >= 2 && stressSignals === 0) {
      // Respiratory agreement strengthens confidence
      result = { modulation: 1.1, context: 'positive' };
    } else if (stressSignals >= 2) {
      // Stress context - transient signal, reduce confidence
      result = { modulation: 0.85, context: 'negative' };
    } else {
      result = { modulation: 1.0, context: 'neutral' };
    }
    
    // Add circadian contextualization note if patterns may vary by time-of-day
    if (circadianContext?.isActive && !circadianContext?.crossTimeConsistency) {
      result.circadianNote = 'Respiratory patterns may vary by time of day';
    }
    
    return result;
  }
}
