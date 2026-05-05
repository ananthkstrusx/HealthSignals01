/**
 * Twinsphere Audit Logging Service
 * 
 * Implements Prompt 9: Audit, Compliance & Traceability
 * 
 * Features:
 * - Full audit logging for all Twinsphere events
 * - Privacy-preserving (hashed identifiers)
 * - Role-based visibility (patients see summaries, compliance sees metadata only)
 * - No PHI exposed in admin views
 */

import { supabase } from '@/integrations/supabase/client';

// =====================================================
// TYPES
// =====================================================

export type TwinsphereAuditEventType = 
  | 'consent_granted'
  | 'consent_revoked'
  | 'data_sent'
  | 'twin_updated'
  | 'insight_generated'
  | 'insight_consumed'
  | 'sync_failed'
  | 'twin_deleted'
  | 'twin_reset';

export type TwinsphereAuditCategory = 
  | 'consent'
  | 'sync'
  | 'insight'
  | 'error'
  | 'management';

export interface TwinsphereAuditEntry {
  id: string;
  userId: string;
  eventType: TwinsphereAuditEventType;
  eventCategory: TwinsphereAuditCategory;
  eventDetails: Record<string, any>;
  consentId?: string;
  payloadId?: string;
  insightId?: string;
  patientVisible: boolean;
  complianceVisible: boolean;
  createdAt: string;
}

export interface PatientAuditSummary {
  eventType: TwinsphereAuditEventType;
  description: string;
  timestamp: string;
}

// =====================================================
// HASHING (Privacy preservation)
// =====================================================

async function hashValue(value: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(value);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('').substring(0, 32);
}

// =====================================================
// EVENT CATEGORY MAPPING
// =====================================================

const EVENT_CATEGORY_MAP: Record<TwinsphereAuditEventType, TwinsphereAuditCategory> = {
  consent_granted: 'consent',
  consent_revoked: 'consent',
  data_sent: 'sync',
  twin_updated: 'sync',
  insight_generated: 'insight',
  insight_consumed: 'insight',
  sync_failed: 'error',
  twin_deleted: 'management',
  twin_reset: 'management',
};

// =====================================================
// PATIENT-FRIENDLY DESCRIPTIONS
// =====================================================

const EVENT_DESCRIPTIONS: Record<TwinsphereAuditEventType, string> = {
  consent_granted: 'Digital Twin modeling enabled',
  consent_revoked: 'Digital Twin modeling disabled',
  data_sent: 'Health data synced to Digital Twin',
  twin_updated: 'Digital Twin model updated',
  insight_generated: 'New insight generated',
  insight_consumed: 'Insight viewed',
  sync_failed: 'Data sync encountered an issue',
  twin_deleted: 'Digital Twin data deleted',
  twin_reset: 'Digital Twin reset to initial state',
};

// =====================================================
// CORE AUDIT FUNCTIONS
// =====================================================

/**
 * Log a Twinsphere audit event
 * Automatically handles privacy hashing and category assignment
 */
export async function logTwinsphereAudit(
  userId: string,
  eventType: TwinsphereAuditEventType,
  details: Record<string, any> = {},
  options?: {
    consentId?: string;
    payloadId?: string;
    insightId?: string;
    patientVisible?: boolean;
  }
): Promise<void> {
  try {
    const actorIdHash = await hashValue(userId);
    
    // Determine visibility based on event type
    const patientVisible = options?.patientVisible ?? !['sync_failed'].includes(eventType);
    const complianceVisible = true; // All events visible to compliance
    const adminPhiVisible = false; // Never expose PHI to admins
    
    // Get role from session if available
    const { data: { user } } = await supabase.auth.getUser();
    const actorRole = user ? 'authenticated_user' : 'system';
    
    await supabase
      .from('acuvital_twinsphere_audit')
      .insert({
        user_id: userId,
        event_type: eventType,
        event_category: EVENT_CATEGORY_MAP[eventType],
        event_details: sanitizeDetails(details),
        consent_id: options?.consentId,
        payload_id: options?.payloadId,
        insight_id: options?.insightId,
        actor_id_hash: actorIdHash,
        actor_role: actorRole,
        patient_visible: patientVisible,
        compliance_visible: complianceVisible,
        admin_phi_visible: adminPhiVisible,
      });
  } catch (error) {
    console.error('[TwinsphereAudit] Failed to log audit event:', error);
    // Don't throw - audit logging should never break main functionality
  }
}

/**
 * Sanitize event details to remove sensitive information
 */
function sanitizeDetails(details: Record<string, any>): Record<string, any> {
  const sanitized: Record<string, any> = {};
  
  for (const [key, value] of Object.entries(details)) {
    // Skip sensitive fields
    if (['password', 'token', 'secret', 'apiKey', 'rawValue'].includes(key)) {
      continue;
    }
    
    // Truncate long strings
    if (typeof value === 'string' && value.length > 500) {
      sanitized[key] = value.substring(0, 500) + '...';
    } else if (typeof value === 'object' && value !== null) {
      // Recursively sanitize objects (shallow)
      sanitized[key] = JSON.stringify(value).length > 1000 
        ? '[Object - truncated]' 
        : value;
    } else {
      sanitized[key] = value;
    }
  }
  
  return sanitized;
}

// =====================================================
// PATIENT VIEW (Summarized entries)
// =====================================================

/**
 * Get patient-friendly audit summaries
 * Shows only patient-visible events with human-readable descriptions
 */
export async function getPatientAuditSummaries(
  userId: string,
  limit: number = 20
): Promise<PatientAuditSummary[]> {
  const { data, error } = await supabase
    .from('acuvital_twinsphere_audit')
    .select('event_type, created_at')
    .eq('user_id', userId)
    .eq('patient_visible', true)
    .order('created_at', { ascending: false })
    .limit(limit);
  
  if (error || !data) return [];
  
  return data.map(row => ({
    eventType: row.event_type as TwinsphereAuditEventType,
    description: EVENT_DESCRIPTIONS[row.event_type as TwinsphereAuditEventType] || row.event_type,
    timestamp: row.created_at,
  }));
}

// =====================================================
// COMPLIANCE VIEW (Metadata only, no PHI)
// =====================================================

export interface ComplianceAuditEntry {
  id: string;
  eventType: TwinsphereAuditEventType;
  eventCategory: TwinsphereAuditCategory;
  actorIdHash: string;
  actorRole: string;
  timestamp: string;
  // No event_details - compliance sees metadata only
}

/**
 * Get compliance audit entries (metadata only)
 * For HIPAA/PDPA compliance reporting
 */
export async function getComplianceAuditEntries(
  filters: {
    eventType?: TwinsphereAuditEventType;
    eventCategory?: TwinsphereAuditCategory;
    startDate?: string;
    endDate?: string;
  },
  limit: number = 100
): Promise<ComplianceAuditEntry[]> {
  let query = supabase
    .from('acuvital_twinsphere_audit')
    .select('id, event_type, event_category, actor_id_hash, actor_role, created_at')
    .eq('compliance_visible', true)
    .order('created_at', { ascending: false })
    .limit(limit);
  
  if (filters.eventType) {
    query = query.eq('event_type', filters.eventType);
  }
  if (filters.eventCategory) {
    query = query.eq('event_category', filters.eventCategory);
  }
  if (filters.startDate) {
    query = query.gte('created_at', filters.startDate);
  }
  if (filters.endDate) {
    query = query.lte('created_at', filters.endDate);
  }
  
  const { data, error } = await query;
  
  if (error || !data) return [];
  
  return data.map(row => ({
    id: row.id,
    eventType: row.event_type as TwinsphereAuditEventType,
    eventCategory: row.event_category as TwinsphereAuditCategory,
    actorIdHash: row.actor_id_hash || '',
    actorRole: row.actor_role || '',
    timestamp: row.created_at,
  }));
}

// =====================================================
// AUDIT STATISTICS
// =====================================================

export interface AuditStatistics {
  totalEvents: number;
  eventsByCategory: Record<TwinsphereAuditCategory, number>;
  eventsByType: Record<TwinsphereAuditEventType, number>;
  lastEventAt: string | null;
}

export async function getAuditStatistics(userId: string): Promise<AuditStatistics> {
  const { data, error } = await supabase
    .from('acuvital_twinsphere_audit')
    .select('event_type, event_category, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  
  if (error || !data) {
    return {
      totalEvents: 0,
      eventsByCategory: {} as Record<TwinsphereAuditCategory, number>,
      eventsByType: {} as Record<TwinsphereAuditEventType, number>,
      lastEventAt: null,
    };
  }
  
  const eventsByCategory: Record<string, number> = {};
  const eventsByType: Record<string, number> = {};
  
  for (const row of data) {
    eventsByCategory[row.event_category] = (eventsByCategory[row.event_category] || 0) + 1;
    eventsByType[row.event_type] = (eventsByType[row.event_type] || 0) + 1;
  }
  
  return {
    totalEvents: data.length,
    eventsByCategory: eventsByCategory as Record<TwinsphereAuditCategory, number>,
    eventsByType: eventsByType as Record<TwinsphereAuditEventType, number>,
    lastEventAt: data.length > 0 ? data[0].created_at : null,
  };
}
