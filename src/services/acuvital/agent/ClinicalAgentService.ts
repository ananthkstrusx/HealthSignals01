/**
 * Clinical Agent Service — Policy-Based Decision Engine
 * 
 * Evaluates risk using DB-stored decision policies.
 * Uses a safe expression parser (no eval/Function).
 * 
 * Performance cap: max 100 policies per evaluation.
 */

import { supabase } from '@/integrations/supabase/client';
import type { ContextBundle } from '../rag/ContextRetrievalService';

// ─── Types ───

export interface SignalSet {
  hr?: number | null;
  hrv?: number | null;
  spo2?: number | null;
  rr?: number | null;
  bpSys?: number | null;
  bpDia?: number | null;
  glucose?: number | null;
  hba1c?: number | null;
  cholesterol?: number | null;
  temperature?: number | null;
  hemoglobin?: number | null;
  cphi?: number | null;
  bmi?: number | null;
  trajectoryBreached?: boolean;
}

export interface DecisionAction {
  type: 'ALERT' | 'ESCALATE' | 'MONITOR' | 'FLAG' | 'REQUEST_TEST';
  target: string;
  message: string;
  test?: string;
}

export interface DecisionOutput {
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  triggers: string[];
  actions: DecisionAction[];
  matchedPolicies: string[];
  timestamp: string;
}

export interface Recommendation {
  priority: number;
  text: string;
  source: string;
}

// ─── Signal Condition Evaluator (Safe, no eval) ───

/** Allowlisted signal condition tokens */
const SIGNAL_CONDITIONS: Record<string, (signals: SignalSet) => boolean> = {
  'HRV_DROP': (s) => s.hrv != null && s.hrv < 20,
  'SPO2_LOW': (s) => s.spo2 != null && s.spo2 < 92,
  'HIGH_BMI': (s) => s.bmi != null && s.bmi >= 30,
  'HR_ELEVATED': (s) => s.hr != null && s.hr > 100,
  'BP_SYS_HIGH': (s) => s.bpSys != null && s.bpSys > 140,
  'BP_DIA_HIGH': (s) => s.bpDia != null && s.bpDia > 90,
  'GLUCOSE_HIGH': (s) => s.glucose != null && s.glucose > 140,
  'HBA1C_HIGH': (s) => s.hba1c != null && s.hba1c > 6.5,
  'CHOLESTEROL_HIGH': (s) => s.cholesterol != null && s.cholesterol > 240,
  'RR_ABNORMAL': (s) => s.rr != null && (s.rr < 12 || s.rr > 20),
  'TEMP_ELEVATED': (s) => s.temperature != null && s.temperature > 37.5,
  'HEMOGLOBIN_LOW': (s) => s.hemoglobin != null && s.hemoglobin < 12.0,
  'CPHI_LOW': (s) => s.cphi != null && s.cphi < 40,
  'TRAJECTORY_BREACH': (s) => s.trajectoryBreached === true,
  'AUTONOMIC_IMBALANCE': (s) => {
    const hrvLow = s.hrv != null && s.hrv < 30;
    const hrHigh = s.hr != null && s.hr > 90;
    return hrvLow && hrHigh;
  },
};

/**
 * Safe expression evaluator for compound conditions.
 * Supports: TOKEN, TOKEN && TOKEN, TOKEN || TOKEN, and combinations.
 * No eval/Function — purely allowlisted token matching.
 */
function evaluateCondition(condition: string, signals: SignalSet): boolean {
  // Split by || first (lower precedence)
  const orGroups = condition.split('||').map(s => s.trim());

  for (const group of orGroups) {
    // Split by && (higher precedence)
    const andTokens = group.split('&&').map(s => s.trim());
    const allTrue = andTokens.every(token => {
      const evaluator = SIGNAL_CONDITIONS[token];
      if (!evaluator) {
        console.warn(`[ClinicalAgent] Unknown condition token: ${token}`);
        return false;
      }
      return evaluator(signals);
    });
    if (allTrue) return true;
  }

  return false;
}

// ─── Severity Ranking ───

const SEVERITY_RANK: Record<string, number> = {
  'low': 1,
  'medium': 2,
  'high': 3,
  'critical': 4,
};

function maxSeverity(a: string, b: string): 'low' | 'medium' | 'high' | 'critical' {
  const rankA = SEVERITY_RANK[a] || 0;
  const rankB = SEVERITY_RANK[b] || 0;
  const max = rankA >= rankB ? a : b;
  return max as 'low' | 'medium' | 'high' | 'critical';
}

// ─── Service ───

class ClinicalAgentService {
  private policiesCache: Array<{
    id: string;
    condition: string;
    action: Record<string, unknown>;
    severity: string;
  }> | null = null;
  private cacheTimestamp = 0;
  private readonly CACHE_TTL_MS = 5 * 60 * 1000;
  private readonly MAX_POLICIES = 100;

  /**
   * Evaluate risk against all active DB policies.
   */
  async evaluateRisk(
    _context: ContextBundle,
    signals: SignalSet
  ): Promise<DecisionOutput> {
    const policies = await this.loadPolicies();
    
    let riskLevel: 'low' | 'medium' | 'high' | 'critical' = 'low';
    const triggers: string[] = [];
    const actions: DecisionAction[] = [];
    const matchedPolicies: string[] = [];

    for (const policy of policies) {
      try {
        if (evaluateCondition(policy.condition, signals)) {
          triggers.push(policy.condition);
          matchedPolicies.push(policy.id);
          riskLevel = maxSeverity(riskLevel, policy.severity);

          const action = policy.action as unknown as DecisionAction;
          if (action && action.type) {
            actions.push({
              type: action.type,
              target: action.target || 'dashboard',
              message: action.message || policy.condition,
              test: action.test,
            });
          }
        }
      } catch (err) {
        console.warn(`[ClinicalAgent] Policy eval error for ${policy.id}:`, err);
      }
    }

    return {
      riskLevel,
      triggers,
      actions,
      matchedPolicies,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Generate human-readable recommendations from a decision.
   */
  generateRecommendations(decision: DecisionOutput): Recommendation[] {
    const recommendations: Recommendation[] = [];
    let priority = 1;

    for (const action of decision.actions) {
      let text = action.message;

      if (action.type === 'ESCALATE') {
        text = `⚠️ ${action.message} — Immediate ${action.target} review required.`;
      } else if (action.type === 'ALERT') {
        text = `🔔 ${action.message} — ${action.target} notification sent.`;
      } else if (action.type === 'REQUEST_TEST') {
        text = `🧪 ${action.message} — Additional ${action.test || 'diagnostic'} test recommended.`;
      } else if (action.type === 'MONITOR') {
        text = `📊 ${action.message} — Continue monitoring.`;
      }

      recommendations.push({
        priority: priority++,
        text,
        source: `policy:${action.type}`,
      });
    }

    // Sort by severity (ESCALATE > ALERT > REQUEST_TEST > MONITOR > FLAG)
    const typePriority: Record<string, number> = {
      ESCALATE: 1, ALERT: 2, REQUEST_TEST: 3, FLAG: 4, MONITOR: 5,
    };
    recommendations.sort((a, b) => {
      const aType = a.source.split(':')[1] || 'MONITOR';
      const bType = b.source.split(':')[1] || 'MONITOR';
      return (typePriority[aType] || 5) - (typePriority[bType] || 5);
    });

    return recommendations;
  }

  /**
   * Load active policies from DB with caching.
   */
  private async loadPolicies() {
    if (this.policiesCache && Date.now() - this.cacheTimestamp < this.CACHE_TTL_MS) {
      return this.policiesCache;
    }

    try {
      const { data, error } = await supabase
        .from('acuvital_decision_policies')
        .select('id, condition, action, severity')
        .eq('active', true)
        .limit(this.MAX_POLICIES);

      if (error || !data) {
        console.warn('[ClinicalAgent] Failed to load policies:', error);
        return this.policiesCache || [];
      }

      this.policiesCache = data.map(row => ({
        id: row.id,
        condition: row.condition,
        action: (row.action as Record<string, unknown>) || {},
        severity: row.severity,
      }));
      this.cacheTimestamp = Date.now();
      return this.policiesCache;
    } catch (err) {
      console.warn('[ClinicalAgent] Policy load error:', err);
      return this.policiesCache || [];
    }
  }

  clearCache(): void {
    this.policiesCache = null;
    this.cacheTimestamp = 0;
  }
}

export const clinicalAgentService = new ClinicalAgentService();
