/**
 * useConsentGatedData Hook
 * 
 * Wraps any AcuVital data fetch with consent checking.
 * This hook ensures that ALL data access goes through the consent enforcement layer.
 */

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { AcuVitalConsentEnforcement, ConsentCheckResult } from '@/services/acuvital/consentEnforcement';
import type { VitalCategory } from '@/services/acuvital/rbacPermissions';

interface ConsentGatedDataResult<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
  accessDenied: boolean;
  denialReason?: string;
  accessType: ConsentCheckResult['accessType'];
  allowedCategories: string[];
  refetch: () => Promise<void>;
}

/**
 * Hook that enforces consent before fetching patient data
 * 
 * @param patientId - The patient whose data is being accessed
 * @param dataFetcher - Function to fetch the data (only called if consent granted)
 * @param requiredCategories - Vital categories needed for this access
 * @param action - Type of action being performed
 */
export function useConsentGatedData<T>(
  patientId: string | undefined,
  dataFetcher: (allowedCategories: string[]) => Promise<T>,
  requiredCategories: VitalCategory[] = ['vitals'],
  action: 'view' | 'annotate' | 'export' = 'view'
): ConsentGatedDataResult<T> {
  const { user } = useAuth();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [accessResult, setAccessResult] = useState<ConsentCheckResult | null>(null);

  const fetchData = useCallback(async () => {
    if (!patientId || !user?.id) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Check consent FIRST
      const consentResult = await AcuVitalConsentEnforcement.checkAccess(
        user.id,
        patientId,
        requiredCategories,
        action
      );

      setAccessResult(consentResult);

      // Log the access attempt if required
      if (consentResult.requiresAudit) {
        await AcuVitalConsentEnforcement.logAccess({
          accessorId: user.id,
          accessorRole: 'user', // Will be determined by context
          patientId,
          action: consentResult.allowed ? 'view_vitals' : 'denied',
          resourceType: 'all',
          vitalCategories: requiredCategories,
          consentId: consentResult.consent?.id,
          accessGranted: consentResult.allowed,
          denialReason: consentResult.denialReason,
          isEmergency: !!consentResult.emergencyAccess,
          emergencyJustification: consentResult.emergencyAccess?.justification,
        });
      }

      // Only fetch data if access is granted
      if (consentResult.allowed) {
        const fetchedData = await dataFetcher(consentResult.allowedCategories);
        setData(fetchedData);
      } else {
        setData(null);
      }
    } catch (err) {
      console.error('Error in consent-gated data fetch:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch data');
    } finally {
      setLoading(false);
    }
  }, [patientId, user?.id, requiredCategories, action, dataFetcher]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  return {
    data,
    loading,
    error,
    accessDenied: accessResult ? !accessResult.allowed : false,
    denialReason: accessResult?.denialReason,
    accessType: accessResult?.accessType || 'denied',
    allowedCategories: accessResult?.allowedCategories || [],
    refetch: fetchData,
  };
}

/**
 * Hook to check if current user has consent to access a patient
 */
export function usePatientConsent(patientId: string | undefined) {
  const { user } = useAuth();
  const [hasConsent, setHasConsent] = useState(false);
  const [consent, setConsent] = useState<ConsentCheckResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkConsent() {
      if (!patientId || !user?.id) {
        setHasConsent(false);
        setLoading(false);
        return;
      }

      // Owner always has access
      if (user.id === patientId) {
        setHasConsent(true);
        setConsent({
          allowed: true,
          accessType: 'owner',
          allowedCategories: ['vitals', 'metabolic', 'electrolytes', 'renal', 'neuro', 'respiratory'],
          allowedMetrics: [],
          requiresAudit: false,
        });
        setLoading(false);
        return;
      }

      try {
        const result = await AcuVitalConsentEnforcement.checkAccess(
          user.id,
          patientId,
          ['vitals', 'metabolic', 'electrolytes', 'renal', 'neuro', 'respiratory'],
          'view'
        );
        setConsent(result);
        setHasConsent(result.allowed);
      } catch (error) {
        console.error('Error checking consent:', error);
        setHasConsent(false);
      } finally {
        setLoading(false);
      }
    }

    checkConsent();
  }, [patientId, user?.id]);

  return {
    hasConsent,
    consent,
    loading,
    isOwner: user?.id === patientId,
    allowedCategories: consent?.allowedCategories || [],
    accessType: consent?.accessType || 'denied',
  };
}

/**
 * Hook to get list of patients who have granted consent to current user
 */
export function useConsentedPatients() {
  const { user } = useAuth();
  const [patients, setPatients] = useState<Array<{
    patientId: string;
    consentType: string;
    categories: string[];
    grantedAt: string;
    expiresAt: string | null;
  }>>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchConsents() {
      if (!user?.id) {
        setLoading(false);
        return;
      }

      try {
        const consents = await AcuVitalConsentEnforcement.getConsentedPatients(user.id);
        setPatients(consents.map(c => ({
          patientId: c.patient_id,
          consentType: c.consent_type,
          categories: c.vital_categories,
          grantedAt: c.granted_at,
          expiresAt: c.expires_at,
        })));
      } catch (error) {
        console.error('Error fetching consented patients:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchConsents();
  }, [user?.id]);

  return { patients, loading };
}
