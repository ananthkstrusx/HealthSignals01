
import { useState, useEffect } from 'react';
import { useToast } from '@/components/ui/use-toast';

/**
 * Generic hook for loading disease data that provides type safety and shared functionality
 */
export function useAIDiseaseData<T>(
  userId: string | undefined,
  timeframe: string,
  enabled: boolean,
  fetchFunction: (userId: string, timeframe: string) => Promise<T[]>,
  diseaseName: string
) {
  const { toast } = useToast();
  const [data, setData] = useState<T[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  useEffect(() => {
    if (!userId || !enabled) return;
    
    const loadData = async () => {
      setIsLoading(true);
      try {
        const riskData = await fetchFunction(userId, timeframe);
        setData(riskData);
      } catch (error) {
        console.error(`Error loading ${diseaseName} risk data:`, error);
        toast({
          title: "Error",
          description: `Failed to load ${diseaseName} risk data. Please try again.`,
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    loadData();
  }, [userId, timeframe, enabled, fetchFunction, diseaseName, toast]);

  return { data, isLoading };
}
