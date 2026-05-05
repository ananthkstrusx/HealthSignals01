
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export const useDataFetching = () => {
  const { user, isAuthenticated } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchHealthData = useCallback(async () => {
    if (!user?.id || !isAuthenticated) {
      console.log("No authenticated user available for fetching health data");
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      // Add retry logic for failed requests
      let retries = 0;
      const maxRetries = 3;
      
      while (retries < maxRetries) {
        try {
          // Fetch basic health data without causing infinite loops
          const { data: profileData, error: profileError } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single();

          if (profileError) {
            throw profileError;
          }

          console.log('Health data fetched successfully');
          break;
        } catch (fetchError: any) {
          retries++;
          if (retries >= maxRetries) {
            throw fetchError;
          }
          // Wait before retrying
          await new Promise(resolve => setTimeout(resolve, 1000 * retries));
        }
      }
    } catch (err: any) {
      console.error('Error in fetchHealthData:', err);
      // Only set error for non-network related issues
      if (!err.message?.includes('Failed to fetch')) {
        setError(err.message || 'An error occurred while fetching data');
      }
    } finally {
      setIsLoading(false);
    }
  }, [user?.id, isAuthenticated]);

  // Only fetch data when user.id changes and user is authenticated
  useEffect(() => {
    if (user?.id && isAuthenticated) {
      // Add a small delay to avoid race conditions
      const timer = setTimeout(() => {
        fetchHealthData();
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [user?.id, isAuthenticated, fetchHealthData]);

  return {
    isLoading,
    error,
    refetch: fetchHealthData
  };
};
