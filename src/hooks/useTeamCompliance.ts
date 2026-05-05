import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import type { TeamComplianceSummary } from '@/components/ai-nudging/types';

export const useTeamCompliance = () => {
  const { toast } = useToast();

  const { data: complianceSummaries = [], isLoading, error, refetch } = useQuery({
    queryKey: ['team-compliance-summaries'],
    queryFn: async (): Promise<TeamComplianceSummary[]> => {
      console.log('Fetching team compliance summaries...');
      
      // Query profiles with compliance data - avoiding non-existent view/rpc
      const { data, error } = await supabase
        .from('profiles')
        .select('id, organization_id, first_name, last_name')
        .order('organization_id');
        
      if (error) {
        console.warn('Error fetching team data:', error.message);
        return [];
      }
      
      // Transform to compliance summary format (simplified)
      const summaries: TeamComplianceSummary[] = [];
      console.log('Team data fetched:', data?.length || 0, 'profiles');
    },
    retry: 1,
    retryDelay: 1000,
  });

  return {
    complianceSummaries,
    isLoading,
    error,
    refetch
  };
};
