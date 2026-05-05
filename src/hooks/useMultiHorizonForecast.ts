import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

export interface HorizonForecast {
  hours: number;
  label: string;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  confidence: number;
  prediction: string;
  projectedValues?: Record<string, number>;
}

export interface MultiHorizonForecastData {
  horizons: HorizonForecast[];
  dataPoints: number;
  generatedAt: string;
  watchPoints: string[];
  keyDrivers: string[];
  stabilityIndex: number;
}

interface ForecastError {
  error: string;
  message?: string;
  dataPoints?: number;
}

export function useMultiHorizonForecast(patientId: string | undefined) {
  return useQuery({
    queryKey: ['multi-horizon-forecast', patientId],
    queryFn: async (): Promise<MultiHorizonForecastData | null> => {
      if (!patientId) return null;

      const { data, error } = await supabase.functions.invoke('multi-horizon-forecast', {
        body: { patientId }
      });

      if (error) {
        console.error('Multi-horizon forecast error:', error);
        throw new Error(error.message || 'Failed to fetch forecast');
      }

      // Check if response indicates insufficient data
      if (data?.error === 'Insufficient data') {
        return null;
      }

      // Check for other errors
      if (data?.error) {
        throw new Error(data.error);
      }

      return data as MultiHorizonForecastData;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    enabled: !!patientId,
    retry: 1,
  });
}
