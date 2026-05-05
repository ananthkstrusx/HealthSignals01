import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

export interface PhysicianPatient {
  id: string;
  first_name?: string;
  last_name?: string;
  contact_email?: string;
  medical_id?: string;
  date_of_birth?: string;
  consent_id: string;
  consent_type: 'full_access' | 'limited_access' | 'emergency_only';
  consent_granted: boolean;
  data_categories: string[];
  expires_at?: string;
}

/**
 * Hook for physicians to access their patients with proper consent management
 * Implements HIPAA-compliant access controls
 */
export const usePhysicianPatients = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [patients, setPatients] = useState<PhysicianPatient[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPatientsWithConsent = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);

      // Fetch all consents where this physician is the medical team member
      const { data: consents, error: consentError } = await supabase
        .from('patient_medical_team_consents')
        .select(`
          id,
          patient_id,
          consent_granted,
          consent_type,
          data_categories,
          expires_at,
          revoked_date
        `)
        .eq('medical_team_member_id', user.id)
        .eq('consent_granted', true)
        .is('revoked_date', null);

      if (consentError) throw consentError;

      if (!consents || consents.length === 0) {
        setPatients([]);
        setLoading(false);
        return;
      }

      // Filter out expired consents
      const activeConsents = consents.filter(consent => {
        if (!consent.expires_at) return true;
        return new Date(consent.expires_at) > new Date();
      });

      // Fetch patient profiles for all active consents
      const patientIds = activeConsents.map(c => c.patient_id);
      
      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email, medical_id, date_of_birth')
        .in('id', patientIds);

      if (profileError) throw profileError;

      // Combine consent and profile data
      const patientsWithConsent: PhysicianPatient[] = profiles?.map(profile => {
        const consent = activeConsents.find(c => c.patient_id === profile.id);
        return {
          ...profile,
          consent_id: consent!.id,
          consent_type: consent!.consent_type as 'full_access' | 'limited_access' | 'emergency_only',
          consent_granted: consent!.consent_granted,
          data_categories: consent!.data_categories || [],
          expires_at: consent!.expires_at,
        };
      }) || [];

      setPatients(patientsWithConsent);
    } catch (err) {
      console.error('Error fetching patients with consent:', err);
      setError('Failed to load patients');
      toast({
        title: 'Error',
        description: 'Failed to load patient list',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  const hasConsentForDataCategory = useCallback((patientId: string, category: string): boolean => {
    const patient = patients.find(p => p.id === patientId);
    if (!patient || !patient.consent_granted) return false;
    
    // Check if consent has expired
    if (patient.expires_at && new Date(patient.expires_at) < new Date()) {
      return false;
    }
    
    return patient.data_categories.includes(category);
  }, [patients]);

  const getPatientConsent = useCallback((patientId: string): PhysicianPatient | null => {
    return patients.find(p => p.id === patientId) || null;
  }, [patients]);

  useEffect(() => {
    fetchPatientsWithConsent();
  }, [fetchPatientsWithConsent]);

  return {
    patients,
    loading,
    error,
    hasConsentForDataCategory,
    getPatientConsent,
    refetch: fetchPatientsWithConsent,
  };
};
