/**
 * CLM: Drift Monitor Service
 * 
 * Detects coefficient instability by comparing current vs synthetic values.
 * Rules: <10% OK, 10-25% Warning, >25% Auto-correct.
 * Logs to clm_drift_log for monitoring dashboard.
 */

import { supabase } from '@/integrations/supabase/client';

export interface DriftResult {
  coefficientName: string;
  currentValue: number;
  syntheticValue: number;
  driftValue: number;
  driftPercent: number;
  status: 'ok' | 'warning' | 'autocorrect';
}

export interface DriftCheckReport {
  userId: string;
  results: DriftResult[];
  checkedAt: Date;
  autoCorrections: number;
}

class DriftMonitorService {
  /**
   * Compute drift for a single coefficient.
   */
  computeDrift(currentK: number, syntheticK: number): DriftResult {
    const driftValue = Math.abs(currentK - syntheticK);
    const driftPercent = syntheticK !== 0 ? (driftValue / Math.abs(syntheticK)) * 100 : 0;

    let status: DriftResult['status'] = 'ok';
    if (driftPercent > 25) status = 'autocorrect';
    else if (driftPercent > 10) status = 'warning';

    return {
      coefficientName: '',
      currentValue: currentK,
      syntheticValue: syntheticK,
      driftValue,
      driftPercent,
      status,
    };
  }

  /**
   * Log a drift measurement to the database.
   */
  async logDrift(userId: string, result: DriftResult): Promise<void> {
    const { error } = await supabase
      .from('clm_drift_log')
      .insert({
        user_id: userId,
        coefficient_name: result.coefficientName,
        current_value: result.currentValue,
        synthetic_value: result.syntheticValue,
        drift_value: result.driftValue,
        drift_percent: result.driftPercent,
        status: result.status,
      });

    if (error) {
      console.warn('⚠️ CLM DriftMonitor: Failed to log drift:', error.message);
    }
  }

  /**
   * Check and correct drift for all coefficients of a user.
   * Returns auto-corrected coefficient values.
   */
  async checkAndCorrectDrift(
    userId: string,
    currentCoefficients: Record<string, number>,
    syntheticCoefficients: Record<string, number>
  ): Promise<DriftCheckReport> {
    const results: DriftResult[] = [];
    let autoCorrections = 0;

    for (const [name, currentK] of Object.entries(currentCoefficients)) {
      const syntheticK = syntheticCoefficients[name] ?? 1.0;
      const drift = this.computeDrift(currentK, syntheticK);
      drift.coefficientName = name;

      if (drift.status === 'autocorrect') {
        // Auto-correct: blend 80% toward synthetic
        const corrected = currentK + 0.8 * (syntheticK - currentK);
        drift.currentValue = corrected;
        currentCoefficients[name] = corrected;
        autoCorrections++;
      }

      results.push(drift);
      // Log all non-ok results
      if (drift.status !== 'ok') {
        await this.logDrift(userId, drift);
      }
    }

    return { userId, results, checkedAt: new Date(), autoCorrections };
  }

  /**
   * Get recent drift logs for a user.
   */
  async getRecentDriftLogs(userId: string, limit = 50): Promise<DriftResult[]> {
    const { data, error } = await supabase
      .from('clm_drift_log')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error || !data) return [];

    return data.map(row => ({
      coefficientName: row.coefficient_name,
      currentValue: row.current_value,
      syntheticValue: row.synthetic_value,
      driftValue: row.drift_value,
      driftPercent: row.drift_percent,
      status: row.status as DriftResult['status'],
    }));
  }
}

export const driftMonitorService = new DriftMonitorService();
