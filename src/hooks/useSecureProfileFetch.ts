/**
 * SECURITY FIX: Secure profile fetching with sanitized logging
 */

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { secureLog } from '@/utils/secureLogger';

export const useSecureProfileFetch = (forceRefresh = 0) => {
  const [isLoading, setIsLoading] = useState(true);
  const [profileData, setProfileData] = useState<any>(null);
  const { user } = useAuth();
  const { toast } = useToast();

  const fetchProfileData = useCallback(async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      
      // Fetch the user's profile data
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .single();
        
      if (error) {
        if (error.code === 'PGRST116') {
          // Profile not found - silently handle this case
          // Don't attempt to auto-create as it may violate RLS policies
          secureLog.log("Profile not found for user");
          setProfileData(null);
        } else {
          throw error;
        }
      } else {
        // Set profile data including the avatar_url if available
        setProfileData(data || {});
      }
    } catch (error: any) {
      secureLog.error("Error in fetchProfileData:", error);
      toast({
        title: "Error",
        description: `Failed to load profile data: ${error.message}`,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  }, [user, toast]);

  useEffect(() => {
    fetchProfileData();
  }, [fetchProfileData, forceRefresh]);

  return { profileData, setProfileData, isLoading, user, fetchProfileData };
};