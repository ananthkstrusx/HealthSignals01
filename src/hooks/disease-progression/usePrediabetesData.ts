
import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/use-toast';
import { getPrediabetesRiskData } from '@/services/aiDiseaseProgressionService';
import { AIPrediabetesRiskModel } from '@/models/aiDiseaseProgressionTypes';

/**
 * Hook to load prediabetes risk data
 */
export function usePrediabetesData(userId: string | undefined, timeframe: string, enabled: boolean) {
  const { toast } = useToast();
  const [data, setData] = useState<AIPrediabetesRiskModel[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  
  useEffect(() => {
    if (!userId || !enabled) return;
    
    const loadData = async () => {
      setIsLoading(true);
      try {
        const prediabetesRiskData = await getPrediabetesRiskData(userId, timeframe);
        setData(prediabetesRiskData);
      } catch (error) {
        console.error("Error loading prediabetes risk data:", error);
        toast({
          title: "Error",
          description: "Failed to load prediabetes risk data. Please try again.",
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
