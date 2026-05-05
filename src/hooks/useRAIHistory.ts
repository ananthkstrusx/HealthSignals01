import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { RhythmAlignmentScore } from '@/types/circadian';

interface RAIHistoryData {
  date: string;
  raiScore: number;
  raiDrift: number;
  confidenceScore: number;
  chronotypeClass: string;
}

export const useRAIHistory = (userId?: string) => {
  const [historyData, setHistoryData] = useState<RAIHistoryData[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const fetchRAIHistory = useCallback(async () => {
    if (!userId) return;
    
    setIsLoading(true);
    console.log('📊 Fetching RAI history for user:', userId);
    
    try {
      const { data, error } = await supabase
        .from('rhythm_alignment_scores')
        .select('*')
        .eq('user_id', userId)
        .order('assessment_date', { ascending: true });

      if (error) throw error;

      if (data) {
        console.log(`✅ Fetched ${data.length} RAI history records`);
        const formattedData: RAIHistoryData[] = data.map((score: any) => ({
          date: new Date(score.assessment_date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
            year: 'numeric'
          }),
          raiScore: score.rai_score * 100,
          raiDrift: score.rai_drift * 100,
          confidenceScore: score.confidence_score * 100,
          chronotypeClass: score.chronotype_class || 'unknown'
        }));
        
        setHistoryData(formattedData);
      }
    } catch (error) {
      console.error('❌ Error fetching RAI history:', error);
      setHistoryData([]);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  // Initial fetch
  useEffect(() => {
    fetchRAIHistory();
  }, [fetchRAIHistory]);

  // Real-time subscription for automatic updates after scans
  useEffect(() => {
    if (!userId) return;

    console.log('🔔 Setting up RAI history real-time subscription for user:', userId);
    
    const channel = supabase
      .channel(`rai-history-${userId}`)
      .on(
        'postgres_changes',
        { 
          event: 'INSERT', 
          schema: 'public', 
          table: 'rhythm_alignment_scores', 
          filter: `user_id=eq.${userId}` 
        },
        (payload) => {
          console.log('🔔 New RAI score detected, refreshing history:', payload);
          fetchRAIHistory();
        }
      )
      .on(
        'postgres_changes',
        { 
          event: 'UPDATE', 
          schema: 'public', 
          table: 'rhythm_alignment_scores', 
          filter: `user_id=eq.${userId}` 
        },
        (payload) => {
          console.log('🔔 RAI score updated, refreshing history:', payload);
          fetchRAIHistory();
        }
      )
      .subscribe();

    return () => {
      console.log('🔕 Cleaning up RAI history subscription');
      supabase.removeChannel(channel);
    };
  }, [userId, fetchRAIHistory]);

  return { historyData, isLoading, refetch: fetchRAIHistory };
};
