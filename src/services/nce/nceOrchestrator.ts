/**
 * NeuroCognitive Engine (NCE) v1.0 — Orchestrator
 * Main entry point: analyze(input) → NCEInsight
 * Pipeline: Encode → Cross-Modal Map → Temporal → Cognitive → Derived → Trust → Build
 */

import {
  NCE_ENGINE_VERSION,
  type NCEInput,
  type NCEInsight,
  type NCEHealthSignalOutput,
  type ModuleContribution,
  type Contradiction,
  type NCERecommendation,
  type ReasoningTrace,
  type RiskLevel,
} from './nceTypes';

import { encodeFace, encodeEye, encodePhysio, encodeEEG } from './featureEncoder';
import { mapToBrainSpace } from './crossModalMapper';
import { processTemporalStep } from './temporalEngine';
import { computeCognitiveState } from './cognitiveStateEngine';
import { computeDerivedMetrics } from './derivedMetricsEngine';
import { computeTrust } from './trustLayer';

// Module weights for unified risk score
const MODULE_WEIGHTS: Record<string, number> = {
  physio: 0.30,
  face: 0.20,
  eye: 0.15,
  cognitive: 0.20,
  temporal: 0.15,
};

export class NeuroCognitiveEngine {
  private embeddingHistory: number[][] = [];

  analyze(input: NCEInput): NCEInsight {
    const reasoning: ReasoningTrace[] = [];
    const now = input.timestamp || new Date().toISOString();

    // Step 1 — Feature Encoding
    reasoning.push({ step: 1, module: 'engine', action: 'encode', detail: 'Encoding input modalities to Z-space.', timestamp: now });

    const faceResult = encodeFace(input.face);
    const eyeResult = encodeEye(input.eye);
    const physioResult = encodePhysio(input.physio);
    const eegResult = encodeEEG(input.eeg);

    const modalities = [
      { name: 'face', available: faceResult.available },
      { name: 'eye', available: eyeResult.available },
      { name: 'physio', available: physioResult.available },
      { name: 'eeg', available: eegResult.available },
    ];
    const activeCount = modalities.filter(m => m.available).length;

    reasoning.push({ step: 1, module: 'engine', action: 'encode_result', detail: `${activeCount} modalities active: ${modalities.filter(m => m.available).map(m => m.name).join(', ')}`, timestamp: now });

    // Step 2 — Cross-Modal Mapping
    reasoning.push({ step: 2, module: 'cross_modal', action: 'map', detail: 'Fusing modalities to brain-aligned Z_neuro.', timestamp: now });

    const crossModalResult = mapToBrainSpace({
      zFace: faceResult.z,
      zEye: eyeResult.z,
      zPhysio: physioResult.z,
      zEeg: eegResult.z,
      faceAvailable: faceResult.available,
      eyeAvailable: eyeResult.available,
      physioAvailable: physioResult.available,
      eegAvailable: eegResult.available,
    });

    const { zNeuro } = crossModalResult;

    if (crossModalResult.alignmentLoss != null) {
      reasoning.push({ step: 2, module: 'cross_modal', action: 'alignment', detail: `EEG alignment loss: ${crossModalResult.alignmentLoss.toFixed(4)}`, timestamp: now });
    }

    // Step 3 — Temporal Intelligence
    reasoning.push({ step: 3, module: 'temporal', action: 'process', detail: 'Computing trajectory and drift.', timestamp: now });

    this.embeddingHistory.push([...zNeuro]);
    if (this.embeddingHistory.length > 20) {
      this.embeddingHistory = this.embeddingHistory.slice(-20);
    }

    const temporal = processTemporalStep(zNeuro);

    reasoning.push({ step: 3, module: 'temporal', action: 'result', detail: `Direction: ${temporal.trajectory_direction}, Drift: ${(temporal.drift_score.value * 100).toFixed(0)}%`, timestamp: now });

    // Step 4 — Cognitive State
    reasoning.push({ step: 4, module: 'cognitive', action: 'compute', detail: 'Deriving cognitive states from Z_neuro.', timestamp: now });

    const cognitiveState = computeCognitiveState(zNeuro);

    reasoning.push({ step: 4, module: 'cognitive', action: 'result', detail: `Fatigue: ${(cognitiveState.fatigue.value * 100).toFixed(0)}%, Attention: ${(cognitiveState.attention.value * 100).toFixed(0)}%`, timestamp: now });

    // Step 5 — Derived Metrics
    reasoning.push({ step: 5, module: 'engine', action: 'derived', detail: 'Computing stability, deviation, recovery.', timestamp: now });

    const baseline = this.embeddingHistory.length > 7 ? this.embeddingHistory[0] : null;
    const derivedMetrics = computeDerivedMetrics(zNeuro, baseline, this.embeddingHistory);

    // Step 6 — Trust Layer
    reasoning.push({ step: 6, module: 'trust', action: 'compute', detail: 'Evaluating confidence and modality agreement.', timestamp: now });

    const trust = computeTrust(
      zNeuro, faceResult.z, eyeResult.z, physioResult.z,
      faceResult.available, eyeResult.available, physioResult.available,
      input
    );

    reasoning.push({ step: 6, module: 'trust', action: 'result', detail: `Confidence: ${(trust.confidence.value * 100).toFixed(0)}%, Agreement: ${(trust.modality_agreement.value * 100).toFixed(0)}%`, timestamp: now });

    // Step 7 — Contradiction Detection
    const contradictions = this.detectContradictions(cognitiveState, physioResult.available, faceResult.available);

    // Step 8 — Risk Fusion
    const { unifiedRiskScore, unifiedRiskLevel, contributions } = this.fuseRisk(
      cognitiveState, temporal, faceResult.available, eyeResult.available, physioResult.available
    );

    // Step 9 — Coherence
    const coherenceScore = this.computeCoherence(contributions, contradictions.length);

    // Step 10 — Recommendations
    const recommendations = this.generateRecommendations(cognitiveState, temporal, trust);

    reasoning.push({ step: 10, module: 'engine', action: 'complete', detail: `NCE analysis complete. Risk: ${unifiedRiskLevel} (${(unifiedRiskScore * 100).toFixed(0)}%), ${contradictions.length} contradictions, ${recommendations.length} recommendations.`, timestamp: now });

    return {
      patientId: input.userId,
      timestamp: now,
      engineVersion: NCE_ENGINE_VERSION,
      cognitiveState,
      derivedMetrics,
      temporalTrajectory: temporal,
      trustLayer: trust,
      coherenceScore,
      contradictions,
      unifiedRiskLevel,
      unifiedRiskScore,
      moduleContributions: contributions,
      recommendations,
      reasoning,
    };
  }

  toHealthSignalOutput(insight: NCEInsight): NCEHealthSignalOutput {
    const riskFlags: string[] = [];
    if (insight.cognitiveState.fatigue.value > 0.7) riskFlags.push('fatigue_high');
    if (insight.cognitiveState.attention.value < 0.3) riskFlags.push('attention_low');
    if (insight.cognitiveState.neuro_risk.value > 0.6) riskFlags.push('neuro_risk_elevated');
    if (insight.cognitiveState.cognitive_load.value > 0.8) riskFlags.push('cognitive_overload');

    return {
      neuro_signals: {
        fatigue_signal: insight.cognitiveState.fatigue.value,
        attention_signal: insight.cognitiveState.attention.value,
        cognitive_load_signal: insight.cognitiveState.cognitive_load.value,
        neuro_risk_signal: insight.cognitiveState.neuro_risk.value,
      },
      derived_signals: {
        stability: insight.derivedMetrics.stability.value,
        deviation: insight.derivedMetrics.deviation.value,
        recovery: insight.derivedMetrics.recovery_rate.value,
      },
      risk_flags: riskFlags,
      confidence: insight.trustLayer.confidence.value,
    };
  }

  private fuseRisk(
    cognitive: ReturnType<typeof computeCognitiveState>,
    temporal: ReturnType<typeof processTemporalStep>,
    faceAvailable: boolean,
    eyeAvailable: boolean,
    physioAvailable: boolean
  ) {
    const contributions: ModuleContribution[] = [];
    let weightedSum = 0;
    let totalWeight = 0;

    // Cognitive contribution
    const cogRisk = (cognitive.neuro_risk.value + cognitive.fatigue.value * 0.5 + (1 - cognitive.attention.value) * 0.3) / 1.8;
    contributions.push({
      module: 'cognitive', status: 'contributed', weight: MODULE_WEIGHTS.cognitive,
      summary: `Cognitive risk: ${(cogRisk * 100).toFixed(0)}%`, riskScore: cogRisk,
    });
    weightedSum += cogRisk * MODULE_WEIGHTS.cognitive;
    totalWeight += MODULE_WEIGHTS.cognitive;

    // Temporal contribution
    const tempRisk = temporal.drift_score.value * 0.5 + temporal.instability_index.value * 0.5;
    contributions.push({
      module: 'temporal', status: 'contributed', weight: MODULE_WEIGHTS.temporal,
      summary: `Temporal drift: ${temporal.trajectory_direction}`, riskScore: tempRisk,
    });
    weightedSum += tempRisk * MODULE_WEIGHTS.temporal;
    totalWeight += MODULE_WEIGHTS.temporal;

    // Physio
    contributions.push({
      module: 'physio', status: physioAvailable ? 'contributed' : 'unavailable',
      weight: physioAvailable ? MODULE_WEIGHTS.physio : 0,
      summary: physioAvailable ? 'Physiological signals active' : 'No physio data',
      riskScore: physioAvailable ? cogRisk * 0.8 : undefined,
    });
    if (physioAvailable) {
      weightedSum += cogRisk * 0.8 * MODULE_WEIGHTS.physio;
      totalWeight += MODULE_WEIGHTS.physio;
    }

    // Face
    contributions.push({
      module: 'face', status: faceAvailable ? 'contributed' : 'unavailable',
      weight: faceAvailable ? MODULE_WEIGHTS.face : 0,
      summary: faceAvailable ? 'Facial landmark analysis active' : 'No face data',
      riskScore: faceAvailable ? cogRisk * 0.6 : undefined,
    });
    if (faceAvailable) {
      weightedSum += cogRisk * 0.6 * MODULE_WEIGHTS.face;
      totalWeight += MODULE_WEIGHTS.face;
    }

    // Eye
    contributions.push({
      module: 'eye', status: eyeAvailable ? 'contributed' : 'unavailable',
      weight: eyeAvailable ? MODULE_WEIGHTS.eye : 0,
      summary: eyeAvailable ? 'Eye tracking active' : 'No eye data',
      riskScore: eyeAvailable ? (1 - cognitive.attention.value) * 0.7 : undefined,
    });
    if (eyeAvailable) {
      weightedSum += (1 - cognitive.attention.value) * 0.7 * MODULE_WEIGHTS.eye;
      totalWeight += MODULE_WEIGHTS.eye;
    }

    // EEG placeholder
    contributions.push({
      module: 'eeg', status: 'unavailable', weight: 0,
      summary: 'EEG not connected — provision available',
    });

    // Cross-modal & trust placeholders
    contributions.push({
      module: 'cross_modal', status: 'contributed', weight: 0,
      summary: 'Cross-modal fusion active',
    });
    contributions.push({
      module: 'trust', status: 'contributed', weight: 0,
      summary: 'Trust layer computed',
    });

    const unifiedRiskScore = totalWeight > 0 ? weightedSum / totalWeight : 0;
    let unifiedRiskLevel: RiskLevel = 'low';
    if (unifiedRiskScore > 0.7) unifiedRiskLevel = 'critical';
    else if (unifiedRiskScore > 0.5) unifiedRiskLevel = 'high';
    else if (unifiedRiskScore > 0.25) unifiedRiskLevel = 'medium';

    return { unifiedRiskScore, unifiedRiskLevel, contributions };
  }

  private computeCoherence(contributions: ModuleContribution[], contradictionCount: number): number {
    const contributing = contributions.filter(c => c.status === 'contributed' && c.riskScore != null);
    if (contributing.length < 2) return 1;

    const scores = contributing.map(c => c.riskScore!);
    const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
    const variance = scores.reduce((s, v) => s + (v - mean) ** 2, 0) / scores.length;

    let coherence = Math.max(0, 1 - variance / 0.25);
    coherence = Math.max(0, coherence - contradictionCount * 0.1);
    return Math.round(coherence * 1000) / 1000;
  }

  private detectContradictions(
    cognitive: ReturnType<typeof computeCognitiveState>,
    physioAvailable: boolean,
    faceAvailable: boolean
  ): Contradiction[] {
    const contradictions: Contradiction[] = [];
    let id = 0;

    // Physio says low fatigue but face/cognitive says high fatigue
    if (physioAvailable && faceAvailable) {
      if (cognitive.fatigue.value > 0.7 && cognitive.attention.value > 0.7) {
        contradictions.push({
          id: `nce-ctr-${++id}`,
          moduleA: 'physio',
          moduleB: 'face',
          dimension: 'fatigue_attention_conflict',
          description: 'High fatigue detected alongside high attention — unusual pattern may indicate compensatory effort.',
          severity: 'warning',
        });
      }
    }

    // High cognitive load with high emotional stability
    if (cognitive.cognitive_load.value > 0.8 && cognitive.emotional_stability.value > 0.8) {
      contradictions.push({
        id: `nce-ctr-${++id}`,
        moduleA: 'cognitive',
        moduleB: 'trust',
        dimension: 'load_stability_conflict',
        description: 'Cognitive overload reported with high emotional stability — cross-modal signals may be inconsistent.',
        severity: 'info',
      });
    }

    return contradictions;
  }

  private generateRecommendations(
    cognitive: ReturnType<typeof computeCognitiveState>,
    temporal: ReturnType<typeof processTemporalStep>,
    trust: ReturnType<typeof computeTrust>
  ): NCERecommendation[] {
    const recs: NCERecommendation[] = [];
    let id = 0;

    if (cognitive.fatigue.value > 0.7) {
      recs.push({ id: `nce-rec-${++id}`, source: 'cognitive', priority: 1, text: 'High fatigue detected — consider rest or reduced cognitive demands.', category: 'clinical' });
    }
    if (cognitive.attention.value < 0.3) {
      recs.push({ id: `nce-rec-${++id}`, source: 'cognitive', priority: 1, text: 'Low attention level — assess for environmental factors or medication effects.', category: 'clinical' });
    }
    if (cognitive.neuro_risk.value > 0.6) {
      recs.push({ id: `nce-rec-${++id}`, source: 'cognitive', priority: 1, text: 'Elevated neuro risk — clinical neurological assessment recommended.', category: 'clinical' });
    }
    if (cognitive.seizure_risk.value > 0.5) {
      recs.push({ id: `nce-rec-${++id}`, source: 'cognitive', priority: 1, text: 'Seizure risk elevated — monitor continuously and alert care team.', category: 'clinical' });
    }
    if (cognitive.decline_risk.value > 0.5) {
      recs.push({ id: `nce-rec-${++id}`, source: 'cognitive', priority: 2, text: 'Cognitive decline risk detected — longitudinal tracking recommended.', category: 'monitoring' });
    }
    if (temporal.trajectory_direction === 'declining') {
      recs.push({ id: `nce-rec-${++id}`, source: 'temporal', priority: 2, text: 'Cognitive trajectory declining — increase monitoring frequency.', category: 'monitoring' });
    }
    if (trust.confidence.value < 0.5) {
      recs.push({ id: `nce-rec-${++id}`, source: 'trust', priority: 3, text: 'Low confidence in cognitive assessment — improve signal quality or add modalities.', category: 'data_quality' });
    }
    if (cognitive.cognitive_load.value > 0.7) {
      recs.push({ id: `nce-rec-${++id}`, source: 'cognitive', priority: 2, text: 'High cognitive load — consider task simplification or breaks.', category: 'lifestyle' });
    }

    recs.sort((a, b) => a.priority - b.priority);
    return recs;
  }
}
