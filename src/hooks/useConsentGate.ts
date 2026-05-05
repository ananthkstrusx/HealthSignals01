import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface ConsentGateResult {
  hasAccess: boolean;
  loading: boolean;
  consentType?: string;
  expiresAt?: string;
}

/**
 * Checks if the current user has valid consent to view a patient's data.
 * - If the current user IS the patient, access is always granted.
 * - Otherwise checks patient_medical_team_consents for an active, non-expired grant.
 */
export const useConsentGate = (
  patientId?: string,
  serviceKey?: string
): ConsentGateResult => {
  const { user } = useAuth();
  const [hasAccess, setHasAccess] = useState(false);
  const [loading, setLoading] = useState(true);
  const [consentType, setConsentType] = useState<string | undefined>();
  const [expiresAt, setExpiresAt] = useState<string | undefined>();

  const checkConsent = useCallback(async () => {
    if (!user) {
      setHasAccess(false);
      setLoading(false);
      return;
    }

    // Patient always has access to their own data
    if (!patientId || user.id === patientId) {
      setHasAccess(true);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      let query = supabase
        .from('patient_medical_team_consents')
        .select('id, consent_granted, consent_type, expires_at, ai_service_key')
        .eq('patient_id', patientId)
        .eq('medical_team_member_id', user.id)
        .eq('consent_granted', true);

      // If serviceKey provided, match it or null (all services)
      if (serviceKey) {
        query = query.or(`ai_service_key.eq.${serviceKey},ai_service_key.is.null`);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error checking consent:', error);
        setHasAccess(false);
        setLoading(false);
        return;
      }

      // Find a valid (non-expired) consent
      const validConsent = (data || []).find(c => {
        if (!c.consent_granted) return false;
        if (c.expires_at && new Date(c.expires_at) < new Date()) return false;
        return true;
      });

      setHasAccess(!!validConsent);
      setConsentType(validConsent?.consent_type);
      setExpiresAt(validConsent?.expires_at);
    } catch (err) {
      console.error('Error in useConsentGate:', err);
      setHasAccess(false);
    } finally {
      setLoading(false);
    }
  }, [user, patientId, serviceKey]);

  useEffect(() => {
    checkConsent();
  }, [checkConsent]);

  return { hasAccess, loading, consentType, expiresAt };
};
