/**
 * CLM: Coefficient Audit Service
 * 
 * Immutable audit trail for all coefficient changes.
 * Supports rollback by restoring previous values from audit history.
 * Healthcare-grade: who changed what, when, why.
 */

import { supabase } from '@/integrations/supabase/client';

export interface AuditEntry {
  id: string;
  userId: string;
  coefficientName: string;
  oldValue: number | null;
  newValue: number;
  reason: string;
  source: 'learning' | 'reconciliation' | 'rollback' | 'manual' | 'autocorrect';
  versionFrom: string | null;
  versionTo: string | null;
  createdAt: string;
}

class CoefficientAuditService {
  /**
   * Log a coefficient change to the audit trail.
   */
  async logChange(
    userId: string,
    coefficientName: string,
    oldValue: number | null,
    newValue: number,
    reason: string,
    source: AuditEntry['source'],
    versionFrom?: string,
    versionTo?: string
  ): Promise<void> {
    const { error } = await supabase
      .from('clm_coefficient_audit')
      .insert({
        user_id: userId,
        coefficient_name: coefficientName,
        old_value: oldValue,
        new_value: newValue,
        reason,
        source,
        version_from: versionFrom ?? null,
        version_to: versionTo ?? null,
      });

    if (error) {
      console.warn('⚠️ CLM Audit: Failed to log change:', error.message);
    }
  }

  /**
   * Get audit history for a user, optionally filtered by coefficient name.
   */
  async getAuditHistory(
    userId: string,
    coefficientName?: string,
    daysBack = 30,
    limit = 100
  ): Promise<AuditEntry[]> {
    const since = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000).toISOString();

    let query = supabase
      .from('clm_coefficient_audit')
      .select('*')
      .eq('user_id', userId)
      .gte('created_at', since)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (coefficientName) {
      query = query.eq('coefficient_name', coefficientName);
    }

    const { data, error } = await query;
    if (error || !data) return [];

    return data.map(row => ({
      id: row.id,
      userId: row.user_id,
      coefficientName: row.coefficient_name,
      oldValue: row.old_value,
      newValue: row.new_value,
      reason: row.reason,
      source: row.source as AuditEntry['source'],
      versionFrom: row.version_from,
      versionTo: row.version_to,
      createdAt: row.created_at,
    }));
  }

  /**
   * Rollback a coefficient to a specific version by finding the audit entry
   * and restoring the old value.
   */
  async rollbackToVersion(
    userId: string,
    coefficientName: string,
    targetVersion: string
  ): Promise<{ success: boolean; restoredValue?: number }> {
    // Find the audit entry for the target version
    const { data, error } = await supabase
      .from('clm_coefficient_audit')
      .select('old_value, new_value, version_to')
      .eq('user_id', userId)
      .eq('coefficient_name', coefficientName)
      .eq('version_to', targetVersion)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data) {
      console.warn('⚠️ CLM Audit: Rollback target not found');
      return { success: false };
    }

    const restoredValue = data.old_value ?? data.new_value;

    // Log the rollback itself as an audit entry
    await this.logChange(
      userId,
      coefficientName,
      null, // current value unknown here
      restoredValue,
      `Rollback to version ${targetVersion}`,
      'rollback',
      undefined,
      targetVersion
    );

    return { success: true, restoredValue };
  }
}

export const coefficientAuditService = new CoefficientAuditService();
