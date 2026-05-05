
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface COPDDataResult {
  data: any;
  isLoading: boolean;
  error: string | null;
}

export function useCOPDData(userId: string | undefined, timeframe: string, enabled: boolean): COPDDataResult {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || !enabled) {
      setData(null);
      setIsLoading(false);
      return;
    }

    const fetchCOPDData = async () => {
      setIsLoading(true);
      setError(null);

      try {
        // Fetch COPD-related data from various tables
        const [
          copdDataInputs,
          copdRiskScores
        ] = await Promise.all([
          supabase
            .from('copd_data_inputs')
            .select('*')
            .eq('user_id', userId)
            .order('created_at', { ascending: false })
            .limit(10),
          supabase
            .from('copd_risk_scores')
            .select('*')
            .eq('user_id', userId)
            .order('assessment_date', { ascending: false })
            .limit(10)
        ]);

        if (copdDataInputs.error) throw copdDataInputs.error;
        if (copdRiskScores.error) throw copdRiskScores.error;

        setData({
          inputs: copdDataInputs.data || [],
          riskScores: copdRiskScores.data || []
        });
      } catch (err) {
        console.error('Error fetching COPD data:', err);
        setError(err instanceof Error ? err.message : 'Failed to fetch COPD data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchCOPDData();
  }, [userId, timeframe, enabled]);

  return {
    data,
    isLoading,
    error
  };
}
