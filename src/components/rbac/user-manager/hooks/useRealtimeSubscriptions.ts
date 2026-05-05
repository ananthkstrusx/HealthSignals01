
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { secureLog } from '@/utils/secureLogger';

export const useRealtimeSubscriptions = (fetchUsers: () => Promise<void>) => {
  useEffect(() => {
    // Set up real-time subscription for profile changes
    const profilesSubscription = supabase
      .channel('profiles-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles'
        },
        (payload) => {
          secureLog.log('Profile change detected');
          // Refresh users when any profile changes
          setTimeout(() => {
            fetchUsers();
          }, 500); // Small delay to ensure consistency
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(profilesSubscription);
    };
  }, [fetchUsers]);
};
