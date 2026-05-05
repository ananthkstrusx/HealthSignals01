
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';

export interface ApplicationPage {
  id: string;
  page_key: string;
  page_name: string;
  page_description?: string;
  category: string;
  created_at: string;
  updated_at: string;
}

export interface RoleBasedDefault {
  id: string;
  role: string;
  page_key: string;
  default_granted: boolean;
  created_at: string;
  updated_at: string;
}

export interface PatientPageConsent {
  id: string;
  patient_id: string;
  medical_team_member_id: string;
  page_key: string;
  granted: boolean;
  granted_at?: string;
  revoked_at?: string;
  expires_at?: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export const useRoleBasedConsents = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [applicationPages, setApplicationPages] = useState<ApplicationPage[]>([]);
  const [roleDefaults, setRoleDefaults] = useState<RoleBasedDefault[]>([]);
  const [patientConsents, setPatientConsents] = useState<PatientPageConsent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchApplicationPages = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('application_pages')
        .select('*')
        .order('category', { ascending: true })
        .order('page_name', { ascending: true });

      if (error) throw error;
      setApplicationPages(data || []);
    } catch (err) {
      console.error('Error fetching application pages:', err);
      setError('Failed to load application pages');
    }
  }, []);

  const fetchRoleDefaults = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('role_based_consent_defaults')
        .select('*')
        .order('role', { ascending: true })
        .order('page_key', { ascending: true });

      if (error) throw error;
      setRoleDefaults(data || []);
    } catch (err) {
      console.error('Error fetching role defaults:', err);
      setError('Failed to load role defaults');
    }
  }, []);

  const fetchPatientConsents = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('patient_page_consents')
        .select('*')
        .eq('patient_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPatientConsents(data || []);
    } catch (err) {
      console.error('Error fetching patient consents:', err);
      setError('Failed to load patient consents');
    }
  }, [user]);

  const initializeConsentForTeamMember = useCallback(async (
    patientId: string,
    medicalTeamMemberId: string
  ) => {
    try {
      const { error } = await supabase.rpc('initialize_patient_consents_for_team_member', {
        p_patient_id: patientId,
        p_medical_team_member_id: medicalTeamMemberId
      });

      if (error) throw error;
      
      // Refresh consents after initialization
      await fetchPatientConsents();
      
      toast({
        title: 'Consents Initialized',
        description: 'Default permissions have been set based on team member role.',
      });
    } catch (err) {
      console.error('Error initializing consents:', err);
      toast({
        title: 'Error',
        description: 'Failed to initialize default permissions.',
        variant: 'destructive',
      });
    }
  }, [fetchPatientConsents, toast]);

  const updatePatientConsent = useCallback(async (
    medicalTeamMemberId: string,
    pageKey: string,
    granted: boolean,
    notes?: string,
    expiresAt?: string
  ) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('patient_page_consents')
        .upsert({
          patient_id: user.id,
          medical_team_member_id: medicalTeamMemberId,
          page_key: pageKey,
          granted,
          granted_at: granted ? new Date().toISOString() : null,
          revoked_at: granted ? null : new Date().toISOString(),
          expires_at: expiresAt || null,
          notes: notes || null,
        })
        .select();

      if (error) throw error;

      // Refresh consents
      await fetchPatientConsents();

      toast({
        title: granted ? 'Consent Granted' : 'Consent Revoked',
        description: `Permission ${granted ? 'granted' : 'revoked'} successfully.`,
      });
    } catch (err) {
      console.error('Error updating consent:', err);
      toast({
        title: 'Error',
        description: 'Failed to update consent.',
        variant: 'destructive',
      });
    }
  }, [user, fetchPatientConsents, toast]);

  const updateRoleDefault = useCallback(async (
    role: string,
    pageKey: string,
    defaultGranted: boolean
  ) => {
    try {
      const { error } = await supabase
        .from('role_based_consent_defaults')
        .upsert({
          role,
          page_key: pageKey,
          default_granted: defaultGranted,
        })
        .select();

      if (error) throw error;

      // Refresh role defaults
      await fetchRoleDefaults();

      toast({
        title: 'Role Default Updated',
        description: `Default permission for ${role} updated successfully.`,
      });
    } catch (err) {
      console.error('Error updating role default:', err);
      toast({
        title: 'Error',
        description: 'Failed to update role default.',
        variant: 'destructive',
      });
    }
  }, [fetchRoleDefaults, toast]);

  const hasConsent = useCallback((medicalTeamMemberId: string, pageKey: string): boolean => {
    const consent = patientConsents.find(
      c => c.medical_team_member_id === medicalTeamMemberId && c.page_key === pageKey
    );

    if (!consent) return false;
    if (consent.revoked_at) return false;
    if (!consent.granted) return false;
    if (consent.expires_at && new Date(consent.expires_at) < new Date()) return false;

    return true;
  }, [patientConsents]);

  const getRoleDefault = useCallback((role: string, pageKey: string): boolean => {
    const roleDefault = roleDefaults.find(
      rd => rd.role === role && rd.page_key === pageKey
    );
    return roleDefault?.default_granted || false;
  }, [roleDefaults]);

  const getConsentStatus = useCallback((medicalTeamMemberId: string, pageKey: string): string => {
    const consent = patientConsents.find(
      c => c.medical_team_member_id === medicalTeamMemberId && c.page_key === pageKey
    );

    if (!consent) return 'No consent recorded';
    if (consent.revoked_at) return 'Revoked';
    if (!consent.granted) return 'Denied';
    if (consent.expires_at && new Date(consent.expires_at) < new Date()) return 'Expired';
    return 'Active';
  }, [patientConsents]);

  const groupPagesByCategory = useCallback(() => {
    return applicationPages.reduce((acc, page) => {
      if (!acc[page.category]) {
        acc[page.category] = [];
      }
      acc[page.category].push(page);
      return acc;
    }, {} as Record<string, ApplicationPage[]>);
  }, [applicationPages]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      
      await Promise.all([
        fetchApplicationPages(),
        fetchRoleDefaults(),
        fetchPatientConsents(),
      ]);
      
      setLoading(false);
    };

    loadData();
  }, [fetchApplicationPages, fetchRoleDefaults, fetchPatientConsents]);

  return {
    applicationPages,
    roleDefaults,
    patientConsents,
    loading,
    error,
    initializeConsentForTeamMember,
    updatePatientConsent,
    updateRoleDefault,
    hasConsent,
    getRoleDefault,
    getConsentStatus,
    groupPagesByCategory,
    refetch: async () => {
      await Promise.all([
        fetchApplicationPages(),
        fetchRoleDefaults(),
        fetchPatientConsents(),
      ]);
    }
  };
};
