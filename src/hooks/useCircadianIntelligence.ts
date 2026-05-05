/**
 * useCircadianIntelligence Hook
 * 
 * Aggregates all 7 Circadian Intelligence parameters
 * Connects to circadian_rhythm_sessions table
 * Enforces data sufficiency gates
 */

import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import {
  calculateCircadianIntelligence,
  calculateDataQuality,
} from '@/services/acuvital/circadian/CircadianIntelligenceCalculators';
import type {
  CircadianRhythmSession,
  CircadianIntelligenceMetrics,
  CircadianDataQuality,
} from '@/types/circadian';

interface UseCircadianIntelligenceResult {
  metrics: CircadianIntelligenceMetrics | null;
  dataQuality: CircadianDataQuality | null;
  isLoading: boolean;
  error: string | null;
  refreshMetrics: () => Promise<void>;
}

export function useCircadianIntelligence(
  userIdOverride?: string
): UseCircadianIntelligenceResult {
  const { user } = useAuth();
  const userId = userIdOverride || user?.id;

  const [metrics, setMetrics] = useState<CircadianIntelligenceMetrics | null>(null);
  const [dataQuality, setDataQuality] = useState<CircadianDataQuality | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchSessions = useCallback(async (): Promise<CircadianRhythmSession[]> => {
    if (!userId) return [];

    try {
      // Fetch last 14 days of sessions for longitudinal analysis
      const fourteenDaysAgo = new Date();
      fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

      const { data, error: fetchError } = await supabase
        .from('circadian_rhythm_sessions')
        .select('*')
        .eq('user_id', userId)
        .gte('created_at', fourteenDaysAgo.toISOString())
        .order('created_at', { ascending: false })
        .limit(50);

      if (fetchError) {
        console.error('❌ Error fetching circadian sessions:', fetchError);
        throw fetchError;
      }

      return (data as CircadianRhythmSession[]) || [];
    } catch (err) {
      console.error('❌ Error in fetchSessions:', err);
      return [];
    }
  }, [userId]);

  const refreshMetrics = useCallback(async () => {
    if (!userId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const sessions = await fetchSessions();
      
      // Calculate data quality first
      const quality = calculateDataQuality(sessions);
      setDataQuality(quality);

      // Calculate full metrics
      const calculatedMetrics = calculateCircadianIntelligence(sessions);
      setMetrics(calculatedMetrics);

      console.log('🌙 Circadian Intelligence calculated:', {
        totalSessions: quality.totalSessions,
        hasMinimumData: quality.hasMinimumData,
        cbiStatus: calculatedMetrics.cbi.status,
      });
    } catch (err) {
      console.error('❌ Error calculating Circadian Intelligence:', err);
      setError(err instanceof Error ? err.message : 'Failed to calculate metrics');
    } finally {
      setIsLoading(false);
    }
  }, [userId, fetchSessions]);

  // Initial load
  useEffect(() => {
    refreshMetrics();
  }, [refreshMetrics]);

  // Listen for circadian data updates
  useEffect(() => {
    const handleUpdate = () => {
      refreshMetrics();
    };

    window.addEventListener('circadian-rai-updated', handleUpdate);
    window.addEventListener('circadian-session-saved', handleUpdate);

    return () => {
      window.removeEventListener('circadian-rai-updated', handleUpdate);
      window.removeEventListener('circadian-session-saved', handleUpdate);
    };
  }, [refreshMetrics]);

  return {
    metrics,
    dataQuality,
    isLoading,
    error,
    refreshMetrics,
  };
}

export default useCircadianIntelligence;
