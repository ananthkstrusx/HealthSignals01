/**
 * Explainability Service — Clinical Reasoning Output
 *
 * Generates structured explanations with SHAP-like contributor rankings
 * and reasoning paths for every clinical decision.
 * Stores explanations in acuvital_explanations (fire-and-forget).
 */

import { supabase } from '@/integrations/supabase/client';
import type { Json } from '@/integrations/supabase/types';
import type { DecisionOutput, SignalSet } from '../agent/ClinicalAgentService';
import type { ContextBundle } from '../rag/ContextRetrievalService';

// ─── Types ───

export interface SignalContributor {
  signal: string;
  value: number | null;
  impact: number;
  direction: 'positive' | 'negative' | 'neutral';
  deviation: number;
  description: string;
}

export interface ReasoningStep {
  step: number;
  description: string;
  evidence: string;
}

export interface Explanation {
  id?: string;
  summary: string;
  riskLevel: string;
  contributors: SignalContributor[];
  reasoningPath: ReasoningStep[];
  timestamp: string;
  confidence: number;
}

// ─── Reference Ranges (used for deviation calculation) ───

const REFERENCE_RANGES: Record<string, { mean: number; std: number; unit: string }> = {
  hr: { mean: 72, std: 12, unit: 'bpm' },
  hrv: { mean: 50, std: 20, unit: 'ms' },
  spo2: { mean: 97, std: 1.5, unit: '%' },
  rr: { mean: 16, std: 3, unit: 'brpm' },
  bpSys: { mean: 120, std: 15, unit: 'mmHg' },
  bpDia: { mean: 80, std: 10, unit: 'mmHg' },
  glucose: { mean: 100, std: 20, unit: 'mg/dL' },
  hba1c: { mean: 5.2, std: 0.5, unit: '%' },
  cholesterol: { mean: 190, std: 30, unit: 'mg/dL' },
  temperature: { mean: 36.6, std: 0.3, unit: '°C' },
  hemoglobin: { mean: 14.5, std: 1.5, unit: 'g/dL' },
  cphi: { mean: 75, std: 15, unit: 'score' },
};

// ─── Service ───

class ExplainabilityService {
  /**
   * Generate a full explanation for a clinical decision.
   */
  generateExplanation(
    decision: DecisionOutput,
    signals: SignalSet,
    _context?: ContextBundle,
    patientId?: string,
    scanId?: string
  ): Explanation {
    const contributors = this.rankContributors(signals);
    const reasoningPath = this.buildReasoningPath(decision, contributors);
    const confidence = this.computeExplanationConfidence(contributors);

    const topContributors = contributors
      .filter(c => Math.abs(c.impact) > 0.1)
      .slice(0, 5)
      .map(c => c.signal)
      .join(', ');

    const summary = decision.triggers.length > 0
      ? `${this.riskLevelLabel(decision.riskLevel)} detected. Primary drivers: ${topContributors || 'multiple signals'}.`
      : 'No significant risk indicators detected. All signals within expected ranges.';

    const explanation: Explanation = {
      summary,
      riskLevel: decision.riskLevel,
      contributors,
      reasoningPath,
      timestamp: new Date().toISOString(),
      confidence,
    };

    // Fire-and-forget: store in DB
    if (patientId) {
      this.storeExplanation(patientId, scanId, explanation, decision).catch(() => {});
    }

    return explanation;
  }

  /**
   * Rank signal contributions by deviation from baseline.
   */
  rankContributors(signals: SignalSet): SignalContributor[] {
    const contributors: SignalContributor[] = [];

    const signalEntries: Array<[string, number | null | boolean | undefined]> = [
      ['hr', signals.hr],
      ['hrv', signals.hrv],
      ['spo2', signals.spo2],
      ['rr', signals.rr],
      ['bpSys', signals.bpSys],
      ['bpDia', signals.bpDia],
      ['glucose', signals.glucose],
      ['hba1c', signals.hba1c],
      ['cholesterol', signals.cholesterol],
      ['temperature', signals.temperature],
      ['hemoglobin', signals.hemoglobin],
      ['cphi', signals.cphi],
    ];

    for (const [signal, value] of signalEntries) {
      if (value == null || typeof value !== 'number') continue;

      const ref = REFERENCE_RANGES[signal];
      if (!ref) continue;

      const zScore = (value - ref.mean) / (ref.std || 1);
      const deviation = Math.abs(zScore);
      const impact = -Math.min(1, deviation / 3); // Normalize: >3σ = max negative impact

      // For signals where lower is worse (HRV, SpO2, hemoglobin)
      const lowerIsWorse = ['hrv', 'spo2', 'hemoglobin', 'cphi'].includes(signal);
      let direction: 'positive' | 'negative' | 'neutral';

      if (deviation < 0.5) {
        direction = 'neutral';
      } else if (lowerIsWorse) {
        direction = value < ref.mean ? 'negative' : 'positive';
      } else {
        direction = value > ref.mean ? 'negative' : 'positive';
      }

      const desc = deviation < 0.5
        ? `${signal} is within normal range (${value} ${ref.unit})`
        : `${signal} deviates ${deviation.toFixed(1)}σ from baseline (${value} vs ${ref.mean} ${ref.unit})`;

      contributors.push({
        signal,
        value,
        impact: direction === 'negative' ? impact : Math.abs(impact) * 0.5,
        direction,
        deviation,
        description: desc,
      });
    }

    // Sort by absolute impact descending
    contributors.sort((a, b) => Math.abs(b.impact) - Math.abs(a.impact));
    return contributors;
  }

  // ─── Private ───

  private buildReasoningPath(
    decision: DecisionOutput,
    contributors: SignalContributor[]
  ): ReasoningStep[] {
    const steps: ReasoningStep[] = [];
    let step = 1;

    // Step 1: Signal assessment
    const abnormalSignals = contributors.filter(c => c.direction === 'negative');
    if (abnormalSignals.length > 0) {
      steps.push({
        step: step++,
        description: `Detected ${abnormalSignals.length} abnormal signal(s)`,
        evidence: abnormalSignals.map(s => `${s.signal}: ${s.description}`).join('; '),
      });
    } else {
      steps.push({
        step: step++,
        description: 'All signals within expected ranges',
        evidence: 'No significant deviations detected',
      });
    }

    // Step 2: Policy triggers
    if (decision.triggers.length > 0) {
      steps.push({
        step: step++,
        description: `${decision.triggers.length} clinical rule(s) triggered`,
        evidence: decision.triggers.join(', '),
      });
    }

    // Step 3: Risk level determination
    steps.push({
      step: step++,
      description: `Risk level assessed as ${decision.riskLevel}`,
      evidence: `Based on ${decision.matchedPolicies.length} matched policies and ${abnormalSignals.length} abnormal signals`,
    });

    // Step 4: Actions
    if (decision.actions.length > 0) {
      steps.push({
        step: step++,
        description: `${decision.actions.length} action(s) recommended`,
        evidence: decision.actions.map(a => `${a.type}: ${a.message}`).join('; '),
      });
    }

    return steps;
  }

  private computeExplanationConfidence(contributors: SignalContributor[]): number {
    if (contributors.length === 0) return 0.5;
    const validCount = contributors.filter(c => c.value != null).length;
    const coverage = validCount / Object.keys(REFERENCE_RANGES).length;
    return Math.min(1, Math.max(0, coverage));
  }

  private riskLevelLabel(level: string): string {
    switch (level) {
      case 'critical': return 'Critical risk';
      case 'high': return 'High risk';
      case 'medium': return 'Moderate risk';
      default: return 'Low risk';
    }
  }

  private async storeExplanation(
    patientId: string,
    scanId: string | undefined,
    explanation: Explanation,
    decision: DecisionOutput
  ): Promise<void> {
    try {
      await supabase.from('acuvital_explanations').insert([{
        patient_id: patientId,
        scan_id: scanId || null,
        explanation: JSON.parse(JSON.stringify({
          summary: explanation.summary,
          risk_level: explanation.riskLevel,
          contributors: explanation.contributors,
          reasoning_path: explanation.reasoningPath,
          confidence: explanation.confidence,
        })) as Json,
        decision_id: decision.matchedPolicies[0] || null,
      }]);
    } catch (err) {
      console.warn('[Explainability] Failed to store explanation:', err);
    }
  }
}

export const explainabilityService = new ExplainabilityService();
