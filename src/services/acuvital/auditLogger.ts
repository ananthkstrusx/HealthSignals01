/**
 * AcuVital Audit Logger Service
 * 
 * Provides immutable audit logging for all AcuVital data access.
 * All logs are write-once and cannot be modified or deleted.
 */

import { supabase } from '@/integrations/supabase/client';

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  accessor_id: string;
  accessor_role: string;
  patient_id: string;
  action: string;
  resource_type: string;
  resource_id?: string;
  vital_categories?: string[];
  specific_metrics?: string[];
  consent_id?: string;
  access_granted: boolean;
  denial_reason?: string;
  is_emergency_access: boolean;
  emergency_justification?: string;
  emergency_reviewed: boolean;
  emergency_reviewed_by?: string;
  emergency_reviewed_at?: string;
}

export interface AuditQueryOptions {
  patientId?: string;
  accessorId?: string;
  action?: string;
  startDate?: Date;
  endDate?: Date;
  onlyDenied?: boolean;
  onlyEmergency?: boolean;
  limit?: number;
  offset?: number;
}

/**
 * Audit logging service for AcuVital compliance
 */
export class AcuVitalAuditLogger {
  /**
   * Get audit trail for a patient (patient view)
   * Shows who accessed their data
   */
  static async getPatientAuditTrail(
    patientId: string,
    options: Omit<AuditQueryOptions, 'patientId'> = {}
  ): Promise<AuditLogEntry[]> {
    let query = supabase
      .from('acuvital_access_audit')
      .select('*')
      .eq('patient_id', patientId)
      .order('timestamp', { ascending: false });

    if (options.action) {
      query = query.eq('action', options.action);
    }
    if (options.startDate) {
      query = query.gte('timestamp', options.startDate.toISOString());
    }
    if (options.endDate) {
      query = query.lte('timestamp', options.endDate.toISOString());
    }
    if (options.onlyDenied) {
      query = query.eq('access_granted', false);
    }
    if (options.onlyEmergency) {
      query = query.eq('is_emergency_access', true);
    }
    if (options.limit) {
      query = query.limit(options.limit);
    }
    if (options.offset) {
      query = query.range(options.offset, options.offset + (options.limit || 50) - 1);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching patient audit trail:', error);
      return [];
    }

    return (data || []) as AuditLogEntry[];
  }

  /**
   * Get audit trail for an accessor (clinician view)
   * Shows what data they accessed
   */
  static async getAccessorAuditTrail(
    accessorId: string,
    options: Omit<AuditQueryOptions, 'accessorId'> = {}
  ): Promise<AuditLogEntry[]> {
    let query = supabase
      .from('acuvital_access_audit')
      .select('*')
      .eq('accessor_id', accessorId)
      .order('timestamp', { ascending: false });

    if (options.limit) {
      query = query.limit(options.limit);
    }

    const { data, error } = await query;

    if (error) {
      console.error('Error fetching accessor audit trail:', error);
      return [];
    }

    return (data || []) as AuditLogEntry[];
  }

  /**
   * Get organization audit metadata (Org Admin view)
   * Returns aggregated, de-identified audit data (no PHI)
   */
  static async getOrgAuditMetadata(
    organizationId: string,
    startDate: Date,
    endDate: Date
  ): Promise<{
    totalAccesses: number;
    deniedAccesses: number;
    emergencyAccesses: number;
    uniqueAccessors: number;
    accessByAction: Record<string, number>;
    accessByResource: Record<string, number>;
  }> {
    // Note: In a real implementation, this would query with org_id filtering
    // For now, return aggregated stats structure
    const { data, error } = await supabase
      .from('acuvital_access_audit')
      .select('action, resource_type, access_granted, is_emergency_access, accessor_id')
      .gte('timestamp', startDate.toISOString())
      .lte('timestamp', endDate.toISOString());

    if (error || !data) {
      return {
        totalAccesses: 0,
        deniedAccesses: 0,
        emergencyAccesses: 0,
        uniqueAccessors: 0,
        accessByAction: {},
        accessByResource: {},
      };
    }

    const uniqueAccessors = new Set(data.map(d => d.accessor_id));
    const accessByAction: Record<string, number> = {};
    const accessByResource: Record<string, number> = {};

    data.forEach(entry => {
      accessByAction[entry.action] = (accessByAction[entry.action] || 0) + 1;
      accessByResource[entry.resource_type] = (accessByResource[entry.resource_type] || 0) + 1;
    });

    return {
      totalAccesses: data.length,
      deniedAccesses: data.filter(d => !d.access_granted).length,
      emergencyAccesses: data.filter(d => d.is_emergency_access).length,
      uniqueAccessors: uniqueAccessors.size,
      accessByAction,
      accessByResource,
    };
  }

  /**
   * Get emergency access entries pending review (Org Admin)
   */
  static async getPendingEmergencyReviews(): Promise<{
    id: string;
    requestor_id: string;
    requestor_role: string;
    patient_id: string;
    justification: string;
    granted_at: string;
    expires_at: string;
    status: string;
  }[]> {
    const { data, error } = await supabase
      .from('acuvital_emergency_access')
      .select('id, requestor_id, requestor_role, patient_id, justification, granted_at, expires_at, status')
      .eq('status', 'expired')
      .is('reviewed_by', null)
      .order('granted_at', { ascending: false });

    if (error) {
      console.error('Error fetching pending reviews:', error);
      return [];
    }

    return data || [];
  }

  /**
   * Review an emergency access event (Org Admin)
   */
  static async reviewEmergencyAccess(
    emergencyId: string,
    reviewerId: string,
    notes: string,
    flagForFollowup: boolean = false
  ): Promise<{ success: boolean; error?: string }> {
    const { error } = await supabase
      .from('acuvital_emergency_access')
      .update({
        status: flagForFollowup ? 'flagged' : 'reviewed',
        reviewed_by: reviewerId,
        reviewed_at: new Date().toISOString(),
        review_notes: notes,
      })
      .eq('id', emergencyId);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  }

  /**
   * Format audit entry for display
   */
  static formatAuditEntry(entry: AuditLogEntry): {
    title: string;
    description: string;
    timestamp: string;
    status: 'granted' | 'denied' | 'emergency';
  } {
    const actionLabels: Record<string, string> = {
      view_vitals: 'Viewed vitals',
      annotate: 'Added annotation',
      export: 'Exported data',
      denied: 'Access denied',
      emergency_access: 'Emergency access',
      consent_grant: 'Consent granted',
      consent_revoke: 'Consent revoked',
    };

    const resourceLabels: Record<string, string> = {
      scan: 'scan data',
      output: 'biomarker outputs',
      trend: 'trend history',
      calibration: 'calibration data',
      consent: 'consent record',
      all: 'all data',
    };

    let status: 'granted' | 'denied' | 'emergency' = 'granted';
    if (!entry.access_granted) status = 'denied';
    if (entry.is_emergency_access) status = 'emergency';

    return {
      title: actionLabels[entry.action] || entry.action,
      description: `${entry.accessor_role} accessed ${resourceLabels[entry.resource_type] || entry.resource_type}${
        entry.vital_categories?.length ? ` (${entry.vital_categories.join(', ')})` : ''
      }`,
      timestamp: new Date(entry.timestamp).toLocaleString(),
      status,
    };
  }
}
