
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { DashboardMetrics } from './types';

export const useDashboardMetrics = (organizationId?: string) => {
  return useQuery({
    queryKey: ['provider-dashboard-metrics', organizationId],
    queryFn: async (): Promise<DashboardMetrics | null> => {
      if (!organizationId) return null;
      
      const { data, error } = await supabase
        .from('provider_dashboard_metrics')
        .select('*')
        .eq('organization_id', organizationId)
        .eq('metric_date', new Date().toISOString().split('T')[0])
        .maybeSingle();

      if (error) {
        console.error('Error fetching dashboard metrics:', error);
        return null;
      }

      return data as DashboardMetrics | null;
    },
    enabled: !!organizationId
  });
};
