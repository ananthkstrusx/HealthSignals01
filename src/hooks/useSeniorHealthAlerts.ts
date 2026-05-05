import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface HealthAlert {
  id: string;
  type: 'info' | 'warning' | 'critical';
  message: string;
  time: string;
  severity: string;
  resolved: boolean;
}

export function useSeniorHealthAlerts(seniorId?: string) {
  const { data: alerts = [], isLoading } = useQuery({
    queryKey: ['senior-health-alerts', seniorId],
    queryFn: async (): Promise<HealthAlert[]> => {
      if (!seniorId) return [];

      // Fetch recent health updates/alerts (last 48 hours)
      const twoDaysAgo = new Date();
      twoDaysAgo.setDate(twoDaysAgo.getDate() - 2);

      const { data, error } = await supabase
        .from('senior_health_updates')
        .select('*')
        .eq('senior_id', seniorId)
        .gte('created_at', twoDaysAgo.toISOString())
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) {
        console.error('Error fetching health alerts:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        return [];
      }

      // Map to alert format
      return data.map(update => {
        const severityMap: Record<string, 'info' | 'warning' | 'critical'> = {
          'low': 'info',
          'medium': 'warning',
          'high': 'critical',
          'critical': 'critical',
          'info': 'info'
        };

        const createdAt = new Date(update.created_at);
        const now = new Date();
        const diffMs = now.getTime() - createdAt.getTime();
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        const diffMins = Math.floor(diffMs / (1000 * 60));

        let timeAgo: string;
        if (diffHours > 24) {
          timeAgo = `${Math.floor(diffHours / 24)} day(s) ago`;
        } else if (diffHours > 0) {
          timeAgo = `${diffHours} hour(s) ago`;
        } else {
          timeAgo = `${diffMins} min ago`;
        }

        return {
          id: update.id,
          type: severityMap[update.severity?.toLowerCase() || 'info'] || 'info',
          message: update.title || update.description || 'Health update',
          time: timeAgo,
          severity: update.severity || 'info',
          resolved: !!update.resolved_at
        };
      });
    },
    enabled: !!seniorId
  });

  return { alerts, isLoading };
}
