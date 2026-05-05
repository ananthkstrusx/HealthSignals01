/**
 * CDAS: Alert Engine
 * 
 * Generates screening alerts from decision output.
 * Supports suppression (dedup within time window, low confidence)
 * and temporal escalation (sustained anomalies).
 * Non-blocking — errors never crash the scan.
 */

import { supabase } from '@/integrations/supabase/client';
import { alertConfigLoader, type AlertConfig } from './alertConfigLoader';
import type { DecisionResult } from './types';
import type { DACLResult } from './daclEngine';

interface AlertInput {
  userId: string;
  scanId: string;
  decision: DecisionResult;
  daclResult?: DACLResult;
  confidence: number;
  anomalyFlag: boolean;
  populationRisk: string;
}

/**
 * Generate and store a screening alert (fire-and-forget).
 */
export async function generateAlert(input: AlertInput): Promise<void> {
  try {
    const config = await alertConfigLoader.getActiveConfig();
    if (!config) return;

    // Only generate alerts for elevated+ priority
    if (input.decision.priority === 'normal') return;

    // Check suppression
    const suppressed = await checkSuppression(input.userId, input.decision.priority, input.confidence, config);
    
    const alertType = input.anomalyFlag ? 'anomaly_override' : 'population_risk';
    const message = buildAlertMessage(input);

    await supabase.from('screening_alerts').insert({
      user_id: input.userId,
      scan_id: input.scanId,
      priority: input.decision.priority,
      alert_type: alertType,
      message,
      anomaly_flag: input.anomalyFlag,
      population_risk: input.populationRisk,
      dacl_context: input.daclResult ? {
        baseRisk: input.daclResult.baseRiskLevel,
        adjustedRisk: input.daclResult.adjustedRiskLevel,
        bmiContext: input.daclResult.bmiContext,
        priorsApplied: input.daclResult.priorsApplied.map(p => p.condition),
        amplificationCapped: input.daclResult.amplificationCapped,
      } : {},
      status: 'active',
      suppressed: suppressed.suppress,
      suppression_reason: suppressed.reason,
    });

    // Check temporal escalation
    if (!suppressed.suppress && input.anomalyFlag) {
      await checkEscalation(input.userId, config);
    }

    console.log(`🔔 Alert generated: ${input.decision.priority} for user ${input.userId.slice(0, 8)}...`, {
      suppressed: suppressed.suppress,
      type: alertType,
    });
  } catch (e) {
    console.warn('⚠️ AlertEngine: Failed to generate alert:', e);
  }
}

// ─── Suppression ───

async function checkSuppression(
  userId: string,
  priority: string,
  confidence: number,
  config: AlertConfig
): Promise<{ suppress: boolean; reason: string | null }> {
  // Critical alerts are never suppressed
  if (priority === 'critical' && config.escalationRules.critical_no_suppress) {
    return { suppress: false, reason: null };
  }

  // Low confidence suppression
  if (confidence < config.lowConfidenceSuppressThreshold && config.suppressionRules.low_confidence_suppress) {
    return { suppress: true, reason: 'Low confidence score' };
  }

  // Duplicate window suppression
  try {
    const windowHours = config.suppressionWindowHours;
    const cutoff = new Date(Date.now() - windowHours * 60 * 60 * 1000).toISOString();

    const { count } = await supabase
      .from('screening_alerts')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', userId)
      .eq('priority', priority)
      .eq('suppressed', false)
      .gte('created_at', cutoff);

    if (count && count > 0 && config.suppressionRules.duplicate_window_hours) {
      return { suppress: true, reason: `Duplicate within ${windowHours}h window` };
    }
  } catch (e) {
    // Don't fail on suppression check errors
  }

  return { suppress: false, reason: null };
}

// ─── Escalation ───

async function checkEscalation(userId: string, config: AlertConfig): Promise<void> {
  if (!config.escalationRules.sustained_anomaly_escalate) return;

  try {
    const threshold = config.escalationScanThreshold;
    const { data } = await supabase
      .from('screening_alerts')
      .select('id, priority')
      .eq('user_id', userId)
      .eq('anomaly_flag', true)
      .eq('suppressed', false)
      .order('created_at', { ascending: false })
      .limit(threshold);

    if (data && data.length >= threshold) {
      // All recent alerts are anomaly-flagged — escalate the latest
      const latest = data[0];
      if (latest.priority !== 'critical') {
        await supabase
          .from('screening_alerts')
          .update({ priority: 'critical', status: 'escalated' })
          .eq('id', latest.id);

        console.log(`🚨 Alert escalated to critical for user ${userId.slice(0, 8)}...`);
      }
    }
  } catch (e) {
    console.warn('⚠️ AlertEngine: Escalation check failed:', e);
  }
}

// ─── Message Builder ───

function buildAlertMessage(input: AlertInput): string {
  const { decision, anomalyFlag, populationRisk } = input;
  
  if (anomalyFlag) {
    return `Anomaly detected: ${decision.reason}. Action: ${decision.actionRecommendation}`;
  }
  
  return `Population risk: ${populationRisk}. ${decision.actionRecommendation}`;
}
