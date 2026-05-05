
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { BehavioralCompliance } from './types';

export const useBehavioralCompliance = (organizationId?: string) => {
  return useQuery({
    queryKey: ['behavioral-compliance', organizationId],
    queryFn: async (): Promise<BehavioralCompliance[]> => {
      if (!organizationId) return [];
      
      const { data, error } = await supabase
        .from('behavioral_compliance')
        .select('*')
        .eq('organization_id', organizationId)
        .eq('metric_date', new Date().toISOString().split('T')[0]);

      if (error) {
        console.error('Error fetching behavioral compliance:', error);
        return [];
      }

      return (data || []) as BehavioralCompliance[];
    },
    enabled: !!organizationId
  });
};
