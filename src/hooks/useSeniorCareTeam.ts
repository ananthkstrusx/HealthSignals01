import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

export interface CareTeamMember {
  id: string;
  senior_id: string;
  care_provider_id: string;
  provider_name: string;
  provider_email: string;
  provider_role: string;
  relationship_type: 'physician' | 'nurse' | 'caregiver' | 'family' | 'therapist' | 'pharmacist';
  is_primary: boolean;
  can_view_health_data: boolean;
  can_send_messages: boolean;
  phone_number?: string;
  availability_status: 'available' | 'busy' | 'offline';
  created_at: string;
}

export function useSeniorCareTeam(seniorId?: string) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  
  const effectiveSeniorId = seniorId || user?.id;

  // Fetch care team members
  const { data: careTeam = [], isLoading } = useQuery({
    queryKey: ['senior-care-team', effectiveSeniorId],
    queryFn: async () => {
      if (!effectiveSeniorId) return [];
      
      console.log('Fetching care team for senior:', effectiveSeniorId);
      
      // Get care team memberships
      const { data: memberships, error: membershipError } = await supabase
        .from('senior_care_team')
        .select('*')
        .eq('senior_id', effectiveSeniorId)
        .order('is_primary', { ascending: false })
        .order('relationship_type');

      if (membershipError) {
        console.error('Error fetching care team memberships:', membershipError);
        throw membershipError;
      }

      console.log('Care team memberships:', memberships);

      if (!memberships || memberships.length === 0) {
        return [];
      }

      // Get provider IDs
      const providerIds = memberships.map(m => m.care_provider_id);

      // Fetch profiles for these providers
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email')
        .in('id', providerIds);

      if (profilesError) {
        console.error('Error fetching provider profiles:', profilesError);
        throw profilesError;
      }

      console.log('Provider profiles:', profiles);

      // Fetch roles for these providers
      const { data: roles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('user_id', providerIds);

      if (rolesError) {
        console.error('Error fetching provider roles:', rolesError);
      }

      console.log('Provider roles:', roles);

      // Combine data
      const careTeamWithDetails = memberships.map(membership => {
        const profile = profiles?.find(p => p.id === membership.care_provider_id);
        const role = roles?.find(r => r.user_id === membership.care_provider_id);
        
        return {
          ...membership,
          provider_name: profile ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() : 'Unknown',
          provider_email: profile?.contact_email || '',
          provider_role: role?.role || 'caregiver'
        };
      });

      console.log('Final care team with details:', careTeamWithDetails);
      return careTeamWithDetails;
    },
    enabled: !!effectiveSeniorId
  });

  // Fetch authorized users (for adding to care team) - show ALL healthcare providers
  const { data: availableProviders = [] } = useQuery({
    queryKey: ['available-care-providers', effectiveSeniorId],
    queryFn: async () => {
      if (!effectiveSeniorId) return [];
      
      console.log('Fetching available providers for senior:', effectiveSeniorId);
      
      // Get ALL users with healthcare roles (not limited by organization)
      const { data: userRoles, error: rolesError } = await supabase
        .from('user_roles')
        .select('user_id, role')
        .in('role', ['physician', 'nurse', 'medical_provider', 'pa_admin'] as const);

      console.log('All healthcare user roles:', userRoles, rolesError);

      if (rolesError) {
        console.error('Error fetching user roles:', rolesError);
        return [];
      }

      if (!userRoles || userRoles.length === 0) {
        console.log('No healthcare providers found');
        return [];
      }

      const providerIds = userRoles.map(r => r.user_id);

      // Get profiles for these providers
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('id, first_name, last_name, contact_email')
        .in('id', providerIds);

      console.log('Provider profiles:', profiles, profilesError);

      if (profilesError) {
        console.error('Error fetching profiles:', profilesError);
        return [];
      }

      if (!profiles || profiles.length === 0) {
        console.log('No profiles found for providers');
        return [];
      }

      // Combine profiles with roles
      const providers = profiles.map(profile => {
        const userRole = userRoles.find(r => r.user_id === profile.id);
        return {
          id: profile.id,
          name: `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Unknown',
          email: profile.contact_email || '',
          role: userRole?.role || 'unknown'
        };
      });

      console.log('Final available providers:', providers);
      return providers;
    },
    enabled: !!effectiveSeniorId
  });

  // Add care team member
  const addCareTeamMember = useMutation({
    mutationFn: async (params: {
      care_provider_id: string;
      relationship_type: CareTeamMember['relationship_type'];
      is_primary?: boolean;
    }) => {
      console.log('Adding care team member:', params, 'for senior:', effectiveSeniorId);
      
      const { data, error } = await supabase
        .from('senior_care_team')
        .insert({
          senior_id: effectiveSeniorId!,
          care_provider_id: params.care_provider_id,
          relationship_type: params.relationship_type,
          is_primary: params.is_primary || false,
          can_view_health_data: true,
          can_send_messages: true,
          availability_status: 'available'
        })
        .select()
        .single();

      if (error) {
        console.error('Error adding care team member:', error);
        throw error;
      }
      
      console.log('Successfully added care team member:', data);
      return data;
    },
    onSuccess: () => {
      console.log('Invalidating care team queries for senior:', effectiveSeniorId);
      queryClient.invalidateQueries({ queryKey: ['senior-care-team', effectiveSeniorId] });
      toast.success('Care team member added');
    },
    onError: (error: Error) => {
      console.error('Failed to add care team member:', error);
      toast.error(`Failed to add: ${error.message}`);
    }
  });

  // Remove care team member
  const removeCareTeamMember = useMutation({
    mutationFn: async (membershipId: string) => {
      const { error } = await supabase
        .from('senior_care_team')
        .delete()
        .eq('id', membershipId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['senior-care-team'] });
      toast.success('Care team member removed');
    }
  });

  return {
    careTeam,
    availableProviders,
    isLoading,
    addCareTeamMember: addCareTeamMember.mutate,
    removeCareTeamMember: removeCareTeamMember.mutate
  };
}
