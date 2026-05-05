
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
  const [error, setError] = useState<Error | null>(null);
  
  useEffect(() => {
    if (!userId || !enabled) return;
    
    const loadData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const riskData = await fetchFunction(userId, timeframe);
        setData(riskData);
      } catch (err: any) {
        console.error(`Error loading ${diseaseName} risk data:`, err);
        setError(err);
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

  return { data, isLoading, error };
}
