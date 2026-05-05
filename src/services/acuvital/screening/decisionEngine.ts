/**
 * PSL+IADL: Decision Engine
 * 
 * Final logic: anomaly OVERRIDES population risk.
 * Combines PSL risk + IADL anomaly into final_priority + reason + action.
 */

import type { RiskResult, AnomalyResult, DecisionResult, FinalPriority } from './types';
import type { DACLResult } from './daclEngine';
import { clinicalAgentService, type SignalSet } from '../agent/ClinicalAgentService';
import { contextRetrievalService } from '../rag/ContextRetrievalService';

/**
 * Produce the final screening decision.
 * Rule: anomaly always overrides population risk.
 * DACL context enriches reasoning but doesn't change anomaly logic.
 */
export function makeDecision(
  populationRisk: RiskResult,
  anomaly: AnomalyResult,
  daclResult?: DACLResult
): DecisionResult {
  // Anomaly override rule
  if (anomaly.flag) {
    const severity = anomaly.severity;
    let priority: FinalPriority;
    let action: string;

    if (severity === 'critical') {
      priority = 'critical';
      action = 'Seek immediate clinical evaluation';
    } else if (severity === 'high') {
      priority = 'high';
      action = 'Repeat scan immediately; clinical evaluation recommended';
    } else if (severity === 'moderate') {
      priority = 'elevated';
      action = 'Repeat scan within 30 minutes; monitor closely';
    } else {
      priority = 'elevated';
      action = 'Monitor and repeat scan at next opportunity';
    }

    const spikeSummary = anomaly.spikes
      .filter(s => s.triggered)
      .map(s => `${s.metric} ${s.delta > 0 ? '↑' : '↓'}${Math.abs(Math.round(s.delta * 100))}%`)
      .join(', ');

    const patternInfo = anomaly.multiSignal.patternsMatched.length > 0
      ? ` (${anomaly.multiSignal.patternsMatched.join(', ')})`
      : '';

    return {
      priority,
      reason: `Anomaly detected: ${spikeSummary}${patternInfo} [${anomaly.temporal.type}]`,
      actionRecommendation: action,
      anomalyOverride: true,
    };
  }

  // No anomaly — use population risk (DACL-adjusted if available)
  const effectiveRisk = daclResult?.enabled ? daclResult.adjustedRiskLevel : populationRisk.level;
  let priority: FinalPriority;
  let action: string;

  if (effectiveRisk === 'high') {
    priority = 'high';
    action = 'Clinical screening recommended';
  } else if (effectiveRisk === 'elevated') {
    priority = 'elevated';
    action = 'Follow-up scan recommended within 24 hours';
  } else if (effectiveRisk === 'moderate') {
    priority = 'normal';
    action = 'Continue regular monitoring';
  } else {
    priority = 'normal';
    action = 'No action needed';
  }

  const daclInfo = daclResult?.enabled && daclResult.priorsApplied.length > 0
    ? ` [DACL: ${daclResult.priorsApplied.map(p => p.condition).join(', ')}; BMI: ${daclResult.bmiContext}]`
    : '';

  return {
    priority,
    reason: `Population risk: ${effectiveRisk}${daclInfo}`,
    actionRecommendation: action,
    anomalyOverride: false,
  };
}

/**
 * Enhanced decision with Clinical Agent policy escalation.
 * Runs the agent layer on top of the standard screening decision.
 * Fire-and-forget — does not block the screening result.
 */
export async function makeDecisionWithAgent(
  populationRisk: RiskResult,
  anomaly: AnomalyResult,
  patientId: string,
  vitals?: Record<string, number | null>,
  daclResult?: DACLResult
): Promise<DecisionResult> {
  const baseDecision = makeDecision(populationRisk, anomaly, daclResult);

  // Fire-and-forget agent evaluation for policy-based escalation
  try {
    const context = await contextRetrievalService.retrievePatientContext(patientId);
    const signals: SignalSet = {
      hr: vitals?.hr ?? null,
      hrv: vitals?.hrv ?? null,
      spo2: vitals?.spo2 ?? null,
      rr: vitals?.rr ?? null,
      bpSys: vitals?.systolicBP ?? null,
      bpDia: vitals?.diastolicBP ?? null,
      trajectoryBreached: baseDecision.priority === 'high' || baseDecision.priority === 'critical',
    };

    const agentDecision = await clinicalAgentService.evaluateRisk(context, signals);

    // If agent finds higher severity, escalate the base decision
    const agentSeverityMap: Record<string, FinalPriority> = {
      'critical': 'critical',
      'high': 'high',
      'medium': 'elevated',
      'low': 'normal',
    };
    const agentPriority = agentSeverityMap[agentDecision.riskLevel] || 'normal';
    const priorityRank: Record<FinalPriority, number> = {
      'normal': 0, 'elevated': 1, 'high': 2, 'critical': 3,
    };

    if (priorityRank[agentPriority] > priorityRank[baseDecision.priority]) {
      return {
        ...baseDecision,
        priority: agentPriority,
        reason: `${baseDecision.reason} | Agent escalation: ${agentDecision.triggers.join(', ')}`,
        actionRecommendation: agentDecision.actions[0]?.message || baseDecision.actionRecommendation,
      };
    }
  } catch (err) {
    console.warn('[DecisionEngine] Agent escalation failed (non-blocking):', err);
  }

  return baseDecision;
}
