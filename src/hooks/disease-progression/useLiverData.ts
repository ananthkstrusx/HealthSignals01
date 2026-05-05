
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { getLiverRiskData } from '@/services/aiDiseaseProgressionService';
import { AILiverRiskModel } from '@/models/aiDiseaseProgressionTypes';

/**
 * Hook to load liver risk data
 */
export function useLiverData(userId: string | undefined, timeframe: string, enabled: boolean) {
  const { toast } = useToast();
  const [data, setData] = useState<AILiverRiskModel[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  useEffect(() => {
    if (!userId || !enabled) return;
    
    const loadData = async () => {
      setIsLoading(true);
      try {
        const liverRiskData = await getLiverRiskData(userId, timeframe);
        setData(liverRiskData);
      } catch (error) {
        console.error("Error loading liver risk data:", error);
        toast({
          title: "Error",
          description: "Failed to load liver risk data. Please try again.",
          variant: "destructive"
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    loadData();
  }, [userId, timeframe, enabled, toast]);

  return { data, isLoading };
}
