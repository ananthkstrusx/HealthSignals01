import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';

export interface PatientMedicalTeamConsent {
  id: string;
  patient_id: string;
  medical_team_member_id: string;
  consent_granted: boolean;
  consent_date?: string;
  revoked_date?: string;
  consent_type: 'full_access' | 'limited_access' | 'emergency_only';
  data_categories: string[];
  notes?: string;
  expires_at?: string;
  created_at: string;
  updated_at: string;
}

export interface CreatePatientConsent {
  medical_team_member_id: string;
  consent_granted: boolean;
  consent_type?: 'full_access' | 'limited_access' | 'emergency_only';
  data_categories?: string[];
  notes?: string;
  expires_at?: string;
}

export const usePatientMedicalTeamConsents = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [consents, setConsents] = useState<PatientMedicalTeamConsent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchConsents = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('patient_medical_team_consents')
        .select('*')
        .eq('patient_id', user.id)
        .order('created_at', { ascending: false });

      if (fetchError) throw fetchError;

      setConsents((data || []) as PatientMedicalTeamConsent[]);
    } catch (err) {
      console.error('Error fetching consents:', err);
      setError('Failed to load consents');
      toast({
        title: 'Error',
        description: 'Failed to load consent settings',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  const grantConsent = useCallback(async (consentData: CreatePatientConsent) => {
    if (!user) throw new Error('User not authenticated');

    try {
      const { data, error } = await supabase
        .from('patient_medical_team_consents')
        .upsert({
          patient_id: user.id,
          medical_team_member_id: consentData.medical_team_member_id,
          consent_granted: consentData.consent_granted,
          consent_type: consentData.consent_type || 'full_access',
          data_categories: consentData.data_categories || ['health_data', 'appointments', 'prescriptions', 'test_results'],
          notes: consentData.notes,
          expires_at: consentData.expires_at,
          consent_date: consentData.consent_granted ? new Date().toISOString() : null,
          revoked_date: !consentData.consent_granted ? new Date().toISOString() : null,
        }, {
          onConflict: 'patient_id,medical_team_member_id'
        })
        .select()
        .single();

      if (error) throw error;

      setConsents(prev => {
        const existing = prev.find(c => c.medical_team_member_id === consentData.medical_team_member_id);
        if (existing) {
          return prev.map(c => c.medical_team_member_id === consentData.medical_team_member_id ? data as PatientMedicalTeamConsent : c);
        }
        return [...prev, data as PatientMedicalTeamConsent];
      });

      toast({
        title: 'Success',
        description: consentData.consent_granted 
          ? 'Consent granted successfully' 
          : 'Consent revoked successfully',
      });

      return data;
    } catch (err) {
      console.error('Error managing consent:', err);
      toast({
        title: 'Error',
        description: 'Failed to update consent',
        variant: 'destructive',
      });
      throw err;
    }
  }, [user, toast]);

  const revokeConsent = useCallback(async (medicalTeamMemberId: string) => {
    return grantConsent({
      medical_team_member_id: medicalTeamMemberId,
      consent_granted: false,
    });
  }, [grantConsent]);

  const hasConsent = useCallback((medicalTeamMemberId: string): boolean => {
    const consent = consents.find(c => c.medical_team_member_id === medicalTeamMemberId);
    if (!consent || !consent.consent_granted) return false;
    
    // Check if consent has expired
    if (consent.expires_at && new Date(consent.expires_at) < new Date()) {
      return false;
    }
    
    return true;
  }, [consents]);

  const getConsentDetails = useCallback((medicalTeamMemberId: string): PatientMedicalTeamConsent | null => {
    return consents.find(c => c.medical_team_member_id === medicalTeamMemberId) || null;
  }, [consents]);

  useEffect(() => {
    fetchConsents();
  }, [fetchConsents]);

  return {
    consents,
    loading,
    error,
    grantConsent,
    revokeConsent,
    hasConsent,
    getConsentDetails,
    refetch: fetchConsents,
  };
};
