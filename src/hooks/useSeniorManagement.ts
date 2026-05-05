import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';

export interface Senior {
  id: string;
  email: string;
  first_name?: string;
  last_name?: string;
  date_of_birth?: string;
  contact_phone?: string;
  relationship_type?: string;
  status?: string;
  consent_status?: string;
  consent_date?: string;
  created_at?: string;
}

export interface FamilyApproval {
  id: string;
  senior_id: string;
  family_member_id: string;
  approval_status: string;
  requested_permissions: any;
  approved_permissions?: any;
  requested_by: string;
  created_at: string;
}

export interface CareTeamConsentRequest {
  id: string;
  senior_id: string;
  care_team_member_id: string;
  consent_status: string;
  consent_scope: any;
  approved_scope?: any;
  request_message?: string;
  response_message?: string;
  created_at: string;
}

export const useSeniorManagement = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [seniors, setSeniors] = useState<Senior[]>([]);
  const [familyApprovals, setFamilyApprovals] = useState<FamilyApproval[]>([]);
  const [consentRequests, setConsentRequests] = useState<CareTeamConsentRequest[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchSeniors = useCallback(async () => {
    if (!user) return;
    
    try {
      setLoading(true);
      
      // First get caregiver_seniors records
      const { data: caregiverSeniorsData, error: caregiverError } = await supabase
        .from('caregiver_seniors')
        .select('*')
        .eq('caregiver_id', user.id)
        .order('created_at', { ascending: false });

      if (caregiverError) throw caregiverError;

      if (!caregiverSeniorsData || caregiverSeniorsData.length === 0) {
        setSeniors([]);
        setLoading(false);
        return;
      }

      // Get senior IDs
      const seniorIds = caregiverSeniorsData.map(item => item.senior_id);

      // Fetch profile data for all seniors
      const { data: profilesData, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, date_of_birth, contact_phone, contact_email')
        .in('id', seniorIds);

      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
      }

      // Merge the data
      const formattedSeniors = caregiverSeniorsData.map((item: any) => {
        const profile = profilesData?.find(p => p.id === item.senior_id);
        return {
          id: item.senior_id,
          email: profile?.contact_email || '',
          first_name: profile?.first_name,
          last_name: profile?.last_name,
          date_of_birth: profile?.date_of_birth,
          contact_phone: profile?.contact_phone,
          relationship_type: item.relationship_type,
          status: item.status,
          consent_status: item.consent_status,
          consent_date: item.consent_date,
          created_at: item.created_at,
        };
      });

      setSeniors(formattedSeniors);
    } catch (error: any) {
      console.error('Error in fetchSeniors:', error);
      toast({
        title: 'Error fetching seniors',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  }, [user, toast]);

  const addSenior = async (seniorEmail: string, relationshipType: string, notes?: string) => {
    if (!user) return;

    try {
      // First, check if user exists with this email
      const { data: authData, error: authError } = await supabase
        .from('profiles')
        .select('id')
        .eq('contact_email', seniorEmail)
        .maybeSingle();

      if (authError || !authData) {
        toast({
          title: 'Senior not found',
          description: 'No user found with this email. Please ensure the senior has an account.',
          variant: 'destructive',
        });
        return;
      }

      // Add to caregiver_seniors
      const { error } = await supabase
        .from('caregiver_seniors')
        .insert({
          caregiver_id: user.id,
          senior_id: authData.id,
          relationship_type: relationshipType,
          status: 'pending',
          consent_status: 'pending',
          consent_notes: notes,
        });

      if (error) throw error;

      toast({
        title: 'Senior added successfully',
        description: 'Consent request has been sent to the senior.',
      });

      fetchSeniors();
    } catch (error: any) {
      toast({
        title: 'Error adding senior',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const bulkAddSeniors = async (seniorsData: Array<{ email: string; relationshipType: string }>) => {
    if (!user) return;

    let successCount = 0;
    let errorCount = 0;

    for (const senior of seniorsData) {
      try {
        const { data: authData, error: authError } = await supabase
          .from('profiles')
          .select('id')
          .eq('contact_email', senior.email)
          .maybeSingle();

        if (authError || !authData) {
          errorCount++;
          continue;
        }

        const { error } = await supabase
          .from('caregiver_seniors')
          .insert({
            caregiver_id: user.id,
            senior_id: authData.id,
            relationship_type: senior.relationshipType,
            status: 'pending',
            consent_status: 'pending',
          });

        if (error) {
          errorCount++;
        } else {
          successCount++;
        }
      } catch {
        errorCount++;
      }
    }

    toast({
      title: 'Bulk upload completed',
      description: `${successCount} seniors added, ${errorCount} failed.`,
      variant: successCount > 0 ? 'default' : 'destructive',
    });

    fetchSeniors();
  };

  const requestCareTeamConsent = async (
    seniorId: string,
    careTeamMemberId: string,
    consentScope: any,
    message?: string
  ) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('care_team_consent_requests')
        .insert({
          senior_id: seniorId,
          care_team_member_id: careTeamMemberId,
          requested_by: user.id,
          consent_scope: consentScope,
          request_message: message,
        });

      if (error) throw error;

      toast({
        title: 'Consent request sent',
        description: 'The senior will be notified to approve the care team member.',
      });

      fetchConsentRequests();
    } catch (error: any) {
      toast({
        title: 'Error requesting consent',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const requestFamilyMemberApproval = async (
    seniorId: string,
    familyMemberId: string,
    permissions: any
  ) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('senior_family_approvals')
        .insert({
          senior_id: seniorId,
          family_member_id: familyMemberId,
          requested_by: user.id,
          requested_permissions: permissions,
        });

      if (error) throw error;

      toast({
        title: 'Family member approval requested',
        description: 'The senior will be notified to approve this family member.',
      });

      fetchFamilyApprovals();
    } catch (error: any) {
      toast({
        title: 'Error requesting approval',
        description: error.message,
        variant: 'destructive',
      });
    }
  };

  const fetchFamilyApprovals = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('senior_family_approvals')
        .select('*')
        .eq('requested_by', user.id);

      if (error) throw error;
      setFamilyApprovals(data || []);
    } catch (error: any) {
      console.error('Error fetching family approvals:', error);
    }
  }, [user]);

  const fetchConsentRequests = useCallback(async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('care_team_consent_requests')
        .select('*')
        .eq('requested_by', user.id);

      if (error) throw error;
      setConsentRequests(data || []);
    } catch (error: any) {
      console.error('Error fetching consent requests:', error);
    }
  }, [user]);

  useEffect(() => {
    if (user) {
      fetchSeniors();
      fetchFamilyApprovals();
      fetchConsentRequests();
    }
  }, [user, fetchSeniors, fetchFamilyApprovals, fetchConsentRequests]);

  return {
    seniors,
    loading,
    familyApprovals,
    consentRequests,
    addSenior,
    bulkAddSeniors,
    requestCareTeamConsent,
    requestFamilyMemberApproval,
    refetch: fetchSeniors,
  };
};
