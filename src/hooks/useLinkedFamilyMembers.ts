import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface LinkedFamilyMember {
  id: string;
  familyMemberId: string;
  familyMemberName: string;
  relationship: string;
}

interface UseLinkedFamilyMembersReturn {
  familyMembers: LinkedFamilyMember[];
  isLoading: boolean;
  error: Error | null;
  refetch: () => void;
}

export function useLinkedFamilyMembers(): UseLinkedFamilyMembersReturn {
  const { user } = useAuth();

  const { data: familyMembers = [], isLoading, error, refetch } = useQuery({
    queryKey: ['linked-family-members', user?.id],
    queryFn: async () => {
      if (!user?.id) return [];

      // Get caregivers linked to this senior via consent management
      // In this system, caregivers can include family members
      const { data, error } = await supabase
        .from('senior_consent_management')
        .select(`
          id,
          caregiver_id,
          relationship_type
        `)
        .eq('senior_id', user.id)
        .eq('consent_status', 'approved')
        .not('caregiver_id', 'is', null);

      if (error) throw error;

      // Fetch caregiver profiles to get names
      const caregiverIds = [...new Set((data || []).map(d => d.caregiver_id).filter(Boolean))];
      
      if (caregiverIds.length === 0) return [];

      const { data: profiles } = await supabase
        .from('profiles')
        .select('id, first_name, last_name')
        .in('id', caregiverIds);

      const profileMap = new Map(profiles?.map(p => [p.id, `${p.first_name || ''} ${p.last_name || ''}`.trim() || 'Family Member']) || []);

      // Transform to LinkedFamilyMember format
      const members: LinkedFamilyMember[] = (data || [])
        .filter(record => record.caregiver_id)
        .map(record => ({
          id: record.id,
          familyMemberId: record.caregiver_id!,
          familyMemberName: profileMap.get(record.caregiver_id!) || 'Family Member',
          relationship: record.relationship_type || 'Family'
        }));

      // Remove duplicates by familyMemberId
      const uniqueMembers = Array.from(
        new Map(members.map(m => [m.familyMemberId, m])).values()
      );

      return uniqueMembers;
    },
    enabled: !!user?.id
  });

  return {
    familyMembers,
    isLoading,
    error: error as Error | null,
    refetch
  };
}
