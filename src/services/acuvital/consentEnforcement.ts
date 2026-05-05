/**
 * AcuVital Consent Enforcement Service
 * 
 * Central gate for ALL data access in AcuVital One.
 * Every request for patient data MUST go through this service.
 * 
 * Core principle: No role can view patient vitals without patient-granted consent.
 */

import { supabase } from '@/integrations/supabase/client';
import type { VitalCategory } from './rbacPermissions';

export interface AcuVitalConsent {
  id: string;
  patient_id: string;
  grantee_id: string;
  grantee_role: string;
  consent_type: 'read_only' | 'read_annotate' | 'full_access';
  vital_categories: string[];
  specific_metrics: string[] | null;
  revoked_reason?: string | null;
  revoked_at?: string | null;
  expires_at: string | null;
  is_active: boolean;
  granted_at: string;
}

export interface EmergencyAccess {
  id: string;
  requestor_id: string;
  patient_id: string;
  justification: string;
  access_scope: string[];
  status: 'active' | 'expired' | 'reviewed' | 'flagged';
  expires_at: string;
}

export interface ConsentCheckResult {
  allowed: boolean;
  accessType: 'full' | 'partial' | 'denied' | 'owner';
  consent?: AcuVitalConsent;
  emergencyAccess?: EmergencyAccess;
  allowedCategories: string[];
  allowedMetrics: string[];
  denialReason?: string;
  requiresAudit: boolean;
}

export interface AccessLogParams {
  accessorId: string;
  accessorRole: string;
  patientId: string;
  action: 'view_vitals' | 'annotate' | 'export' | 'denied' | 'emergency_access' | 'consent_grant' | 'consent_revoke';
  resourceType: 'scan' | 'output' | 'trend' | 'calibration' | 'consent' | 'all';
  resourceId?: string;
  vitalCategories?: string[];
  specificMetrics?: string[];
  consentId?: string;
  accessGranted: boolean;
  denialReason?: string;
  isEmergency?: boolean;
  emergencyJustification?: string;
}

/**
 * Central consent enforcement service
 */
export class AcuVitalConsentEnforcement {
  /**
   * Check if accessor has valid consent to view patient data
   * This is the MAIN entry point - call before ANY data access
   */
  static async checkAccess(
    accessorId: string,
    patientId: string,
    requestedCategories: VitalCategory[] = ['vitals'],
    action: 'view' | 'annotate' | 'export' = 'view'
  ): Promise<ConsentCheckResult> {
    // Owner always has full access to their own data
    if (accessorId === patientId) {
      return {
        allowed: true,
        accessType: 'owner',
        allowedCategories: ['vitals', 'metabolic', 'electrolytes', 'renal', 'neuro', 'respiratory'],
        allowedMetrics: [],
        requiresAudit: false,
      };
    }

    // Check for active consent
    const consent = await this.getActiveConsent(accessorId, patientId);
    
    if (consent) {
      // Validate consent type for the action
      if (action === 'annotate' && consent.consent_type === 'read_only') {
        return {
          allowed: false,
          accessType: 'denied',
          allowedCategories: [],
          allowedMetrics: [],
          denialReason: 'Consent is read-only, annotation not permitted',
          requiresAudit: true,
        };
      }
      
      if (action === 'export' && consent.consent_type !== 'full_access') {
        return {
          allowed: false,
          accessType: 'denied',
          allowedCategories: [],
          allowedMetrics: [],
          denialReason: 'Consent does not permit data export',
          requiresAudit: true,
        };
      }

      // Check category permissions
      const allowedCategories = consent.vital_categories.filter(
        cat => requestedCategories.includes(cat as VitalCategory)
      );

      if (allowedCategories.length === 0) {
        return {
          allowed: false,
          accessType: 'denied',
          consent,
          allowedCategories: [],
          allowedMetrics: [],
          denialReason: `Consent does not include requested categories: ${requestedCategories.join(', ')}`,
          requiresAudit: true,
        };
      }

      return {
        allowed: true,
        accessType: allowedCategories.length === requestedCategories.length ? 'full' : 'partial',
        consent,
        allowedCategories,
        allowedMetrics: consent.specific_metrics || [],
        requiresAudit: true,
      };
    }

    // Check for emergency access
    const emergency = await this.getActiveEmergencyAccess(accessorId, patientId);
    
    if (emergency) {
      return {
        allowed: true,
        accessType: 'full',
        emergencyAccess: emergency,
        allowedCategories: emergency.access_scope,
        allowedMetrics: [],
        requiresAudit: true,
      };
    }

    // No consent or emergency access - deny
    return {
      allowed: false,
      accessType: 'denied',
      allowedCategories: [],
      allowedMetrics: [],
      denialReason: 'No valid consent or emergency access',
      requiresAudit: true,
    };
  }

  /**
   * Get active consent for accessor to view patient data
   */
  static async getActiveConsent(
    accessorId: string,
    patientId: string
  ): Promise<AcuVitalConsent | null> {
    const { data, error } = await supabase
      .from('acuvital_consents')
      .select('*')
      .eq('grantee_id', accessorId)
      .eq('patient_id', patientId)
      .eq('is_active', true)
      .or('expires_at.is.null,expires_at.gt.now()')
      .single();

    if (error || !data) return null;
    return data as AcuVitalConsent;
  }

  /**
   * Get all consents granted by a patient
   */
  static async getPatientConsents(patientId: string): Promise<AcuVitalConsent[]> {
    const { data, error } = await supabase
      .from('acuvital_consents')
      .select('*')
      .eq('patient_id', patientId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching patient consents:', error);
      return [];
    }
    return (data || []) as AcuVitalConsent[];
  }

  /**
   * Get all patients who have granted consent to accessor
   */
  static async getConsentedPatients(accessorId: string): Promise<AcuVitalConsent[]> {
    const { data, error } = await supabase
      .from('acuvital_consents')
      .select('*')
      .eq('grantee_id', accessorId)
      .eq('is_active', true)
      .or('expires_at.is.null,expires_at.gt.now()')
      .order('granted_at', { ascending: false });

    if (error) {
      console.error('Error fetching consented patients:', error);
      return [];
    }
    return (data || []) as AcuVitalConsent[];
  }

  /**
   * Get active emergency access
   */
  static async getActiveEmergencyAccess(
    requestorId: string,
    patientId: string
  ): Promise<EmergencyAccess | null> {
    const { data, error } = await supabase
      .from('acuvital_emergency_access')
      .select('*')
      .eq('requestor_id', requestorId)
      .eq('patient_id', patientId)
      .eq('status', 'active')
      .gt('expires_at', new Date().toISOString())
      .single();

    if (error || !data) return null;
    return data as EmergencyAccess;
  }

  /**
   * Grant consent from patient to grantee
   */
  static async grantConsent(params: {
    patientId: string;
    granteeId: string;
    granteeRole: string;
    consentType: 'read_only' | 'read_annotate' | 'full_access';
    vitalCategories: string[];
    specificMetrics?: string[];
    duration?: '24h' | '7d' | '30d' | 'ongoing';
  }): Promise<{ success: boolean; consent?: AcuVitalConsent; error?: string }> {
    const expiresAt = params.duration === 'ongoing' 
      ? null 
      : this.calculateExpiry(params.duration || '7d');

    const { data, error } = await supabase
      .from('acuvital_consents')
      .upsert({
        patient_id: params.patientId,
        grantee_id: params.granteeId,
        grantee_role: params.granteeRole,
        consent_type: params.consentType,
        vital_categories: params.vitalCategories,
        specific_metrics: params.specificMetrics || null,
        expires_at: expiresAt,
        is_active: true,
        granted_at: new Date().toISOString(),
        revoked_at: null,
        revoked_reason: null,
      }, {
        onConflict: 'patient_id,grantee_id',
      })
      .select()
      .single();

    if (error) {
      console.error('Error granting consent:', error);
      return { success: false, error: error.message };
    }

    // Log the consent grant
    await this.logAccess({
      accessorId: params.patientId,
      accessorRole: 'patient',
      patientId: params.patientId,
      action: 'consent_grant',
      resourceType: 'consent',
      resourceId: data.id,
      vitalCategories: params.vitalCategories,
      accessGranted: true,
    });

    return { success: true, consent: data as AcuVitalConsent };
  }

  /**
   * Revoke consent immediately
   */
  static async revokeConsent(
    consentId: string,
    patientId: string,
    reason?: string
  ): Promise<{ success: boolean; error?: string }> {
    const { error } = await supabase
      .from('acuvital_consents')
      .update({
        is_active: false,
        revoked_at: new Date().toISOString(),
        revoked_reason: reason || 'patient_revoked',
      })
      .eq('id', consentId)
      .eq('patient_id', patientId); // Ensure patient owns this consent

    if (error) {
      console.error('Error revoking consent:', error);
      return { success: false, error: error.message };
    }

    // Log the revocation
    await this.logAccess({
      accessorId: patientId,
      accessorRole: 'patient',
      patientId,
      action: 'consent_revoke',
      resourceType: 'consent',
      resourceId: consentId,
      accessGranted: true,
    });

    return { success: true };
  }

  /**
   * Log every access attempt (granted or denied)
   * This creates an immutable audit trail
   */
  static async logAccess(params: AccessLogParams): Promise<void> {
    try {
      await supabase.from('acuvital_access_audit').insert({
        accessor_id: params.accessorId,
        accessor_role: params.accessorRole,
        patient_id: params.patientId,
        action: params.action,
        resource_type: params.resourceType,
        resource_id: params.resourceId,
        vital_categories: params.vitalCategories,
        specific_metrics: params.specificMetrics,
        consent_id: params.consentId,
        access_granted: params.accessGranted,
        denial_reason: params.denialReason,
        is_emergency_access: params.isEmergency || false,
        emergency_justification: params.emergencyJustification,
      });
    } catch (error) {
      console.error('Failed to log access:', error);
      // Don't throw - logging failure shouldn't block access
    }
  }

  /**
   * Request emergency (break-glass) access
   */
  static async requestEmergencyAccess(params: {
    requestorId: string;
    requestorRole: string;
    patientId: string;
    justification: string;
    accessScope: string[];
    durationMinutes?: number;
  }): Promise<{ success: boolean; emergency?: EmergencyAccess; error?: string }> {
    const duration = params.durationMinutes || 60;
    const expiresAt = new Date(Date.now() + duration * 60 * 1000).toISOString();

    const { data, error } = await supabase
      .from('acuvital_emergency_access')
      .insert({
        requestor_id: params.requestorId,
        requestor_role: params.requestorRole,
        patient_id: params.patientId,
        justification: params.justification,
        access_scope: params.accessScope,
        duration_minutes: duration,
        status: 'active',
        expires_at: expiresAt,
        patient_notified: true,
        patient_notified_at: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) {
      console.error('Error requesting emergency access:', error);
      return { success: false, error: error.message };
    }

    // Log the emergency access
    await this.logAccess({
      accessorId: params.requestorId,
      accessorRole: params.requestorRole,
      patientId: params.patientId,
      action: 'emergency_access',
      resourceType: 'all',
      vitalCategories: params.accessScope,
      accessGranted: true,
      isEmergency: true,
      emergencyJustification: params.justification,
    });

    return { success: true, emergency: data as EmergencyAccess };
  }

  /**
   * Calculate expiry date from duration string
   */
  private static calculateExpiry(duration: '24h' | '7d' | '30d'): string {
    const now = new Date();
    switch (duration) {
      case '24h':
        return new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString();
      case '7d':
        return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
      case '30d':
        return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
      default:
        return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
    }
  }
}
