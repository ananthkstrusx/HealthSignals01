import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface LinkedSenior {
  seniorId: string;
  seniorName: string;
  relationship: string;
}

export function useLinkedSenior(familyMemberId?: string) {
  const { data: linkedSenior, isLoading } = useQuery({
    queryKey: ['linked-senior', familyMemberId],
    queryFn: async (): Promise<LinkedSenior | null> => {
      if (!familyMemberId) return null;

      // First try senior_family_approvals table (approved family-senior links)
      const { data: approvals, error: approvalsError } = await supabase
        .from('senior_family_approvals')
        .select('senior_id')
        .eq('family_member_id', familyMemberId)
        .eq('approval_status', 'approved')
        .limit(1);

      if (approvalsError) {
        console.error('Error fetching family approvals:', approvalsError);
      }

      if (approvals && approvals.length > 0) {
        const seniorId = approvals[0].senior_id;
        
        // Get senior's name from profiles
        const { data: profile } = await supabase
          .from('profiles')
          .select('first_name, last_name')
          .eq('id', seniorId)
          .single();

        return {
          seniorId,
          seniorName: profile 
            ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Your Loved One'
            : 'Your Loved One',
          relationship: 'family'
        };
      }

      // Fallback: Check senior_care_team for family relationship type
      const { data: careTeam, error: careTeamError } = await supabase
        .from('senior_care_team')
        .select('senior_id')
        .eq('care_provider_id', familyMemberId)
        .eq('relationship_type', 'family')
        .limit(1);

      if (careTeamError) {
        console.error('Error fetching care team:', careTeamError);
      }

      if (careTeam && careTeam.length > 0) {
        const seniorId = careTeam[0].senior_id;
        
        const { data: profile } = await supabase
          .from('profiles')
          .select('first_name, last_name')
          .eq('id', seniorId)
          .single();

        return {
          seniorId,
          seniorName: profile 
            ? `${profile.first_name || ''} ${profile.last_name || ''}`.trim() || 'Your Loved One'
            : 'Your Loved One',
          relationship: 'family'
        };
      }

      return null;
    },
    enabled: !!familyMemberId
  });

  return { linkedSenior, isLoading };
}
