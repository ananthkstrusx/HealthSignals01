
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { WellbeingTrend } from './types';

export const useWellbeingTrends = (organizationId?: string) => {
  return useQuery({
    queryKey: ['wellbeing-trends', organizationId],
    queryFn: async (): Promise<WellbeingTrend[]> => {
      if (!organizationId) return [];
      
      const { data, error } = await supabase
        .from('wellbeing_trends')
        .select('*')
        .eq('organization_id', organizationId)
        .order('month_year');

      if (error) {
        console.error('Error fetching wellbeing trends:', error);
        return [];
      }

      return (data || []) as WellbeingTrend[];
    },
    enabled: !!organizationId
  });
};
