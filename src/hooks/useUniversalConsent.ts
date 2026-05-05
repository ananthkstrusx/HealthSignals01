import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';

export interface AIService {
  id: string;
  page_key: string;
  page_name: string;
  page_description?: string;
  category: string;
  route_path?: string;
}

export interface ConsentGrant {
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
  ai_service_key?: string;
  grantee_role?: string;
  created_at: string;
  updated_at: string;
}

export interface EligibleUser {
  id: string;
  first_name: string;
  last_name: string;
  email?: string;
  role: 'physician' | 'nurse' | 'family_member';
  relationship_type?: string;
}

export interface GrantConsentParams {
  grantee_id: string;
  grantee_role: 'physician' | 'nurse' | 'family_member';
  consent_type: 'full_access' | 'limited_access' | 'emergency_only';
  ai_service_key?: string; // null = all services
  data_categories?: string[];
  notes?: string;
  expires_at?: string;
}

export const useUniversalConsent = (aiServiceKey?: string) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [consents, setConsents] = useState<ConsentGrant[]>([]);
  const [aiServices, setAIServices] = useState<AIService[]>([]);
  const [eligibleUsers, setEligibleUsers] = useState<EligibleUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(true);

  // Fetch AI services from application_pages
  const fetchAIServices = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('application_pages')
        .select('*')
        .eq('category', 'AI Services')
        .order('page_name');

      if (error) throw error;
      setAIServices((data || []) as AIService[]);
    } catch (err) {
      console.error('Error fetching AI services:', err);
    }
  }, []);

  // Fetch consents for the current user
  const fetchConsents = useCallback(async () => {
    if (!user) return;

    try {
      setLoading(true);
      let query = supabase
        .from('patient_medical_team_consents')
        .select('*')
        .eq('patient_id', user.id)
        .order('created_at', { ascending: false });

      // If aiServiceKey is provided, filter by it
      if (aiServiceKey) {
        query = query.or(`ai_service_key.eq.${aiServiceKey},ai_service_key.is.null`);
      }

      const { data, error } = await query;
      if (error) throw error;
      setConsents((data || []) as ConsentGrant[]);
    } catch (err) {
      console.error('Error fetching consents:', err);
      toast({
        title: 'Error',
        description: 'Failed to load consent settings',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [user, aiServiceKey, toast]);

  // Fetch eligible users (physicians, nurses, family members)
  const fetchEligibleUsers = useCallback(async () => {
    if (!user) return;

    try {
      setLoadingUsers(true);
      const eligible: EligibleUser[] = [];

      // Get user's organization(s)
      const { data: userOrgs } = await supabase
        .from('user_organizations')
        .select('organization_id')
        .eq('user_id', user.id);

      const orgIds = userOrgs?.map(o => o.organization_id) || [];

      if (orgIds.length > 0) {
        // Fetch physicians and nurses from same organization(s)
        const { data: orgUsers } = await supabase
          .from('user_organizations')
          .select('user_id')
          .in('organization_id', orgIds);

        const userIds = orgUsers?.map(u => u.user_id).filter(id => id !== user.id) || [];

        if (userIds.length > 0) {
          // Get roles for these users
          const { data: rolesData } = await supabase
            .from('user_roles')
            .select('user_id, role')
            .in('user_id', userIds)
            .in('role', ['physician', 'nurse']);

          const medicalUserIds = rolesData?.map(r => r.user_id) || [];

          if (medicalUserIds.length > 0) {
            const { data: profiles } = await supabase
              .from('profiles')
              .select('id, first_name, last_name, contact_email')
              .in('id', medicalUserIds);

            profiles?.forEach(p => {
              const role = rolesData?.find(r => r.user_id === p.id)?.role;
              if (role) {
                eligible.push({
                  id: p.id,
                  first_name: p.first_name || '',
                  last_name: p.last_name || '',
                  email: p.contact_email,
                  role: role as 'physician' | 'nurse',
                });
              }
            });
          }
        }
      }

      // Fetch approved family members from senior_family_approvals table
      const { data: familyApprovals } = await (supabase
        .from('senior_family_approvals')
        .select('*') as any)
        .eq('senior_id', user.id)
        .eq('status', 'approved');

      if (familyApprovals && familyApprovals.length > 0) {
        const familyUserIds = familyApprovals.map((f: any) => f.family_member_id).filter(Boolean);
        
        if (familyUserIds.length > 0) {
          const { data: familyProfiles } = await supabase
            .from('profiles')
            .select('id, first_name, last_name, contact_email')
            .in('id', familyUserIds);

          familyProfiles?.forEach(p => {
            const member = familyApprovals.find((f: any) => f.family_member_id === p.id);
            eligible.push({
              id: p.id,
              first_name: p.first_name || '',
              last_name: p.last_name || '',
              email: p.contact_email,
              role: 'family_member',
              relationship_type: (member as any)?.relationship_type || 'Family',
            });
          });
        }
      }

      setEligibleUsers(eligible);
    } catch (err) {
      console.error('Error fetching eligible users:', err);
    } finally {
      setLoadingUsers(false);
    }
  }, [user]);

  // Grant consent
  const grantConsent = useCallback(async (params: GrantConsentParams) => {
    if (!user) throw new Error('User not authenticated');

    try {
      const { data, error } = await supabase
        .from('patient_medical_team_consents')
        .upsert({
          patient_id: user.id,
          medical_team_member_id: params.grantee_id,
          consent_granted: true,
          consent_type: params.consent_type,
          data_categories: params.data_categories || ['health_data', 'ai_analysis', 'vitals', 'biomarkers'],
          notes: params.notes,
          expires_at: params.expires_at,
          ai_service_key: params.ai_service_key || null,
          grantee_role: params.grantee_role,
          consent_date: new Date().toISOString(),
          revoked_date: null,
        })
        .select()
        .single();

      if (error) throw error;

      // Log to audit trail
      await supabase.from('consent_audit_log').insert({
        consent_id: data.id,
        patient_id: user.id,
        grantee_id: params.grantee_id,
        action: 'granted',
        ai_service_key: params.ai_service_key,
        grantee_role: params.grantee_role,
        consent_type: params.consent_type,
        data_categories: params.data_categories,
        notes: params.notes,
      });

      await fetchConsents();

      toast({
        title: 'Consent Granted',
        description: 'Access has been successfully granted.',
      });

      return data;
    } catch (err) {
      console.error('Error granting consent:', err);
      toast({
        title: 'Error',
        description: 'Failed to grant consent',
        variant: 'destructive',
      });
      throw err;
    }
  }, [user, toast, fetchConsents]);

  // Revoke consent
  const revokeConsent = useCallback(async (consentId: string) => {
    if (!user) throw new Error('User not authenticated');

    try {
      const consent = consents.find(c => c.id === consentId);
      
      const { error } = await supabase
        .from('patient_medical_team_consents')
        .update({
          consent_granted: false,
          revoked_date: new Date().toISOString(),
        })
        .eq('id', consentId);

      if (error) throw error;

      // Log to audit trail
      if (consent) {
        await supabase.from('consent_audit_log').insert({
          consent_id: consentId,
          patient_id: user.id,
          grantee_id: consent.medical_team_member_id,
          action: 'revoked',
          ai_service_key: consent.ai_service_key,
          grantee_role: consent.grantee_role,
          consent_type: consent.consent_type,
        });
      }

      await fetchConsents();

      toast({
        title: 'Consent Revoked',
        description: 'Access has been successfully revoked.',
      });
    } catch (err) {
      console.error('Error revoking consent:', err);
      toast({
        title: 'Error',
        description: 'Failed to revoke consent',
        variant: 'destructive',
      });
      throw err;
    }
  }, [user, consents, toast, fetchConsents]);

  // Check if a specific user has consent for a specific AI service
  const hasConsent = useCallback((granteeId: string, serviceKey?: string): boolean => {
    const matchingConsents = consents.filter(c => 
      c.medical_team_member_id === granteeId &&
      c.consent_granted &&
      (!c.expires_at || new Date(c.expires_at) > new Date())
    );

    if (serviceKey) {
      return matchingConsents.some(c => 
        c.ai_service_key === serviceKey || c.ai_service_key === null
      );
    }

    return matchingConsents.length > 0;
  }, [consents]);

  // Get active consents (optionally filtered by service)
  const getActiveConsents = useCallback((serviceKey?: string): ConsentGrant[] => {
    return consents.filter(c => {
      if (!c.consent_granted) return false;
      if (c.expires_at && new Date(c.expires_at) < new Date()) return false;
      
      if (serviceKey) {
        return c.ai_service_key === serviceKey || c.ai_service_key === null;
      }
      return true;
    });
  }, [consents]);

  useEffect(() => {
    fetchAIServices();
    fetchConsents();
    fetchEligibleUsers();
  }, [fetchAIServices, fetchConsents, fetchEligibleUsers]);

  return {
    consents,
    aiServices,
    eligibleUsers,
    loading,
    loadingUsers,
    grantConsent,
    revokeConsent,
    hasConsent,
    getActiveConsents,
    refetch: fetchConsents,
    refetchUsers: fetchEligibleUsers,
  };
};
