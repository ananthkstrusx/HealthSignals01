import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface BioResilienceReading {
  id: string;
  user_id: string;
  reading_id?: string;
  hydration_index_percent: number;
  fatigue_index_score: number;
  stress_load_index: number;
  bioresilience_score: number;
  hydration_alert: string;
  fatigue_alert: string;
  stress_alert: string;
  bioresilience_alert: string;
  confidence_score: number;
  signal_quality: string;
  scan_date: string;
  created_at: string;
  derived_features?: any;
}

export const useBioResilienceReadings = (userId?: string) => {
  const [latestReading, setLatestReading] = useState<BioResilienceReading | null>(null);
  const [historicalReadings, setHistoricalReadings] = useState<BioResilienceReading[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchLatestReading = useCallback(async () => {
    console.log('🔬 useBioResilienceReadings - fetchLatestReading called with userId:', userId);
    if (!userId) {
      console.log('🔬 useBioResilienceReadings - No userId provided');
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('bio_resilience_readings')
        .select('*')
        .eq('user_id', userId)
        .order('scan_date', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) {
        console.error('Error fetching latest bio-resilience reading:', error);
        return;
      }

      console.log('🔬 useBioResilienceReadings - fetched data:', data);
      setLatestReading(data as BioResilienceReading);
    } catch (error) {
      console.error('Error in fetchLatestReading:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  const fetchHistoricalReadings = useCallback(async () => {
    if (!userId) return;

    try {
      const { data, error } = await supabase
        .from('bio_resilience_readings')
        .select('*')
        .eq('user_id', userId)
        .order('scan_date', { ascending: false })
        .limit(10);

      if (error) {
        console.error('Error fetching historical bio-resilience readings:', error);
        return;
      }

      setHistoricalReadings((data || []) as BioResilienceReading[]);
    } catch (error) {
      console.error('Error in fetchHistoricalReadings:', error);
    }
  }, [userId]);

  const addReading = useCallback(async (readingData: Partial<BioResilienceReading>) => {
    if (!userId) {
      console.error('User ID is required to add bio-resilience reading');
      return false;
    }

    try {
      const { data, error } = await supabase
        .from('bio_resilience_readings')
        .insert([{
          ...readingData,
          user_id: userId,
          scan_date: readingData.scan_date || new Date().toISOString(),
        }])
        .select()
        .single();

      if (error) {
        console.error('Error saving bio-resilience reading:', error);
        return false;
      }

      if (data) {
        setLatestReading(data as BioResilienceReading);
        await fetchHistoricalReadings();
      }

      return true;
    } catch (error) {
      console.error('Error in addReading:', error);
      return false;
    }
  }, [userId, fetchHistoricalReadings]);

  const refetchData = useCallback(() => {
    fetchLatestReading();
    fetchHistoricalReadings();
  }, [fetchLatestReading, fetchHistoricalReadings]);

  useEffect(() => {
    fetchLatestReading();
    fetchHistoricalReadings();
  }, [fetchLatestReading, fetchHistoricalReadings]);

  return {
    latestReading,
    historicalReadings,
    isLoading,
    addReading,
    refetchData
  };
};