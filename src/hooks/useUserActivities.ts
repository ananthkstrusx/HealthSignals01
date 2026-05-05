
import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { UserActivity, fetchUserActivities, ActivityType, logActivity } from '@/services/activityService';

export const useUserActivities = (limit: number = 10) => {
  const [activities, setActivities] = useState<UserActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const loadActivities = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchUserActivities(limit);
      setActivities(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to load activities';
      setError(errorMessage);
      toast({
        title: 'Error',
        description: 'Failed to load recent activities',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const addActivity = async (
    activityType: ActivityType,
    description: string,
    metadata: Record<string, any> = {}
  ): Promise<boolean> => {
    const success = await logActivity(activityType, description, metadata);
    if (success) {
      // Refresh activities to show the new one
      await loadActivities();
    }
    return success;
  };

  useEffect(() => {
    loadActivities();
  }, [limit]);

  // Set up real-time subscription for activities
  useEffect(() => {
    const setupRealtimeSubscription = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) return;

      const channel = supabase
        .channel('user_activities_changes')
        .on(
          'postgres_changes',
          {
            event: 'INSERT',
            schema: 'public',
            table: 'user_activities',
            filter: `user_id=eq.${user.id}`
          },
          () => {
            // Reload activities when a new one is added
            loadActivities();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    };

    setupRealtimeSubscription();
  }, []);

  return {
    activities,
    loading,
    error,
    refetch: loadActivities,
    addActivity
  };
};
