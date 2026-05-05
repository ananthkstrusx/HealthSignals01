import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/components/ui/use-toast';
import { secureLog } from '@/utils/secureLogger';

export const useProfileFetch = (forceRefresh = 0) => {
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
      
      // SECURITY FIX: Use secure logging - no user ID exposure
      secureLog.log("Fetching profile data");
      
      // Retry logic for transient database errors (e.g., schema cache issues)
      let lastError: any = null;
      const maxRetries = 3;

      for (let attempt = 0; attempt < maxRetries; attempt++) {
        const { data, error } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();
          
        if (!error) {
          // SECURITY FIX: Don't log profile data - may contain sensitive info
          secureLog.log("Profile data loaded successfully");
          setProfileData(data || {});
          return; // Success - exit the function
        }
        
        lastError = error;
        
        // Don't retry on "not found" - this is an expected case
        if (error.code === 'PGRST116') {
          secureLog.log("Profile not found for user");
          setProfileData(null);
          return;
        }
        
        // For schema cache or transient errors, wait and retry
        if (attempt < maxRetries - 1) {
          const backoffMs = 1000 * (attempt + 1); // 1s, 2s, 3s
          secureLog.log(`Profile fetch attempt ${attempt + 1} failed, retrying in ${backoffMs}ms...`);
          await new Promise(resolve => setTimeout(resolve, backoffMs));
        }
      }

      // All retries exhausted - now throw the error
      secureLog.error("Error fetching profile after retries:", lastError);
      throw lastError;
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