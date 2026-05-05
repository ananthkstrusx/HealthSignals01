
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import type { DashboardAlert } from './types';

export const useDashboardAlerts = (organizationId?: string) => {
  return useQuery({
    queryKey: ['dashboard-alerts', organizationId],
    queryFn: async (): Promise<DashboardAlert[]> => {
      if (!organizationId) return [];
      
      const { data, error } = await supabase
        .from('dashboard_alerts')
        .select('*')
        .eq('organization_id', organizationId)
        .eq('is_active', true)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching dashboard alerts:', error);
        return [];
      }

      return (data || []) as DashboardAlert[];
    },
    enabled: !!organizationId
  });
};
