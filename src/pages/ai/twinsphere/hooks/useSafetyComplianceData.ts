import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/auth/AuthProvider';

export interface ConsentStatus {
  dataProcessing: boolean;
  aiPredictions: boolean;
  clinicianSharing: boolean;
  researchUse: boolean;
  lastUpdated: string | null;
}

export interface AuditLogEntry {
  id: string;
  action: string;
  actor: string;
  timestamp: string;
  details: string;
  category: 'access' | 'modification' | 'inference' | 'consent';
}

interface RawAuditLog {
  id: string;
  user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  details: Record<string, any> | null;
  created_at: string;
}

interface RawConsent {
  id: string;
  patient_id: string;
  page_key: string;
  granted: boolean;
  granted_at: string | null;
  updated_at: string;
}

// Map page_key to consent types
const CONSENT_KEY_MAP: Record<string, keyof Omit<ConsentStatus, 'lastUpdated'>> = {
  'diagnostic-data': 'dataProcessing',
  'data-processing': 'dataProcessing',
  'ai_insights': 'aiPredictions',
  'ai-predictions': 'aiPredictions',
  'dashboard': 'clinicianSharing',
  'clinician-sharing': 'clinicianSharing',
  'research-use': 'researchUse',
  'research': 'researchUse',
};

// Map action types to categories
function getAuditCategory(action: string, resourceType: string): AuditLogEntry['category'] {
  if (action.includes('consent') || resourceType === 'consent') return 'consent';
  if (action.includes('access') || action.includes('view') || action.includes('role_access')) return 'access';
  if (action.includes('predict') || action.includes('inference') || action.includes('forecast')) return 'inference';
  return 'modification';
}

// Format actor name from action/resource
function getActorName(action: string, resourceType: string, userId: string | null): string {
  if (resourceType === 'user_roles') return 'Auth System';
  if (action.includes('twin')) return 'Digital Twin Engine';
  if (action.includes('predict') || action.includes('forecast')) return 'TFT Ensemble';
  if (action.includes('consent')) return 'Consent Store';
  if (action.includes('safety')) return 'Safety Engine';
  return userId ? 'User' : 'VitalLynx System';
}

// Format details from JSONB
function formatDetails(details: Record<string, any> | null, action: string): string {
  if (!details) return action;
  
  if (details.roles_accessed) return `Accessed ${details.roles_accessed} role(s)`;
  if (details.operation) return `Operation: ${details.operation}`;
  if (details.timestamp) return `Timestamp: ${new Date(details.timestamp).toLocaleString()}`;
  
  const keys = Object.keys(details);
  if (keys.length > 0) {
    return keys.slice(0, 2).map(k => `${k}: ${details[k]}`).join(', ');
  }
  
  return action;
}

export function useSafetyComplianceData(patientId: string) {
  const { user } = useAuth();
  const [consentStatus, setConsentStatus] = useState<ConsentStatus>({
    dataProcessing: false,
    aiPredictions: false,
    clinicianSharing: false,
    researchUse: false,
    lastUpdated: null,
  });
  const [auditLog, setAuditLog] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchConsentStatus = useCallback(async () => {
    if (!patientId) return;

    try {
      const { data, error: fetchError } = await supabase
        .from('patient_page_consents')
        .select('id, patient_id, page_key, granted, granted_at, updated_at')
        .eq('patient_id', patientId)
        .order('updated_at', { ascending: false });

      if (fetchError) throw fetchError;

      const consents = data as RawConsent[] | null;
      
      if (consents && consents.length > 0) {
        const newStatus: ConsentStatus = {
          dataProcessing: false,
          aiPredictions: false,
          clinicianSharing: false,
          researchUse: false,
          lastUpdated: consents[0]?.updated_at || null,
        };

        consents.forEach((consent) => {
          const consentType = CONSENT_KEY_MAP[consent.page_key];
          if (consentType && consent.granted) {
            newStatus[consentType] = true;
          }
        });

        // Find the most recent update date
        const latestUpdate = consents.reduce((latest, c) => {
          const date = new Date(c.updated_at);
          return date > latest ? date : latest;
        }, new Date(0));
        
        newStatus.lastUpdated = latestUpdate.toISOString().split('T')[0];

        setConsentStatus(newStatus);
      }
    } catch (err) {
      console.error('Error fetching consent status:', err);
      setError('Failed to load consent status');
    }
  }, [patientId]);

  const fetchAuditLog = useCallback(async () => {
    try {
      const { data, error: fetchError } = await supabase
        .from('security_audit_log')
        .select('id, user_id, action, resource_type, resource_id, details, created_at')
        .order('created_at', { ascending: false })
        .limit(10);

      if (fetchError) throw fetchError;

      const logs = data as RawAuditLog[] | null;
      
      if (logs && logs.length > 0) {
        const formattedLogs: AuditLogEntry[] = logs.map((log) => ({
          id: log.id,
          action: log.action.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
          actor: getActorName(log.action, log.resource_type, log.user_id),
          timestamp: new Date(log.created_at).toLocaleTimeString('en-US', { 
            hour12: false,
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit'
          }),
          details: formatDetails(log.details, log.action),
          category: getAuditCategory(log.action, log.resource_type),
        }));

        setAuditLog(formattedLogs);
      }
    } catch (err) {
      console.error('Error fetching audit log:', err);
      setError('Failed to load audit log');
    }
  }, []);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      
      await Promise.all([
        fetchConsentStatus(),
        fetchAuditLog(),
      ]);
      
      setLoading(false);
    };

    loadData();
  }, [fetchConsentStatus, fetchAuditLog]);

  return {
    consentStatus,
    auditLog,
    loading,
    error,
    refetchConsents: fetchConsentStatus,
    refetchAuditLog: fetchAuditLog,
  };
}
