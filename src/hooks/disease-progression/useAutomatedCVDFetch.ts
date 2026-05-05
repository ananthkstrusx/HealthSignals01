
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { CVDApiService } from '@/services/diseaseProgression/cvdApiService';
import { useToast } from '@/components/ui/use-toast';

export function useAutomatedCVDFetch(enabled: boolean) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [isFetching, setIsFetching] = useState(false);
  const [lastFetchTime, setLastFetchTime] = useState<Date | null>(null);

  useEffect(() => {
    if (!user?.id || !enabled) return;

    const fetchCVDData = async () => {
      setIsFetching(true);
      try {
        const cvdApiService = new CVDApiService();
        const apiResponse = await cvdApiService.fetchCVDRiskFromAPI(user.id);
        
        if (apiResponse) {
          await cvdApiService.storeCVDRiskAssessment(user.id, apiResponse);
          setLastFetchTime(new Date());
          
          toast({
            title: "CVD Risk Updated",
            description: `Risk score: ${Math.round(apiResponse.risk_score)}% (${apiResponse.risk_level})`,
          });
        }
      } catch (error) {
        console.error('Error in automated CVD fetch:', error);
        toast({
          title: "CVD Data Fetch Failed",
          description: "Could not fetch latest CVD risk assessment from API",
          variant: "destructive"
        });
      } finally {
        setIsFetching(false);
      }
    };

    // Check if we should fetch data (e.g., every hour)
    const shouldFetch = !lastFetchTime || 
      (new Date().getTime() - lastFetchTime.getTime()) > 60 * 60 * 1000; // 1 hour

    if (shouldFetch) {
      fetchCVDData();
    }

    // Set up periodic fetching (every hour)
    const interval = setInterval(() => {
      fetchCVDData();
    }, 60 * 60 * 1000); // 1 hour

    return () => clearInterval(interval);
  }, [user?.id, enabled, lastFetchTime, toast]);

  return {
    isFetching,
    lastFetchTime
  };
}
