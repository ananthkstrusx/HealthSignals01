import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export interface WellnessStats {
  latestMood: 'great' | 'okay' | 'down' | null;
  averageSleepHours: number | null;
  latestActivityLevel: string | null;
  moodTrend: 'improving' | 'stable' | 'declining' | null;
  lastMoodDate: string | null;
}

export function useSeniorWellnessData(seniorId?: string) {
  const { data: wellnessStats, isLoading } = useQuery({
    queryKey: ['senior-wellness-stats', seniorId],
    queryFn: async (): Promise<WellnessStats> => {
      if (!seniorId) {
        return {
          latestMood: null,
          averageSleepHours: null,
          latestActivityLevel: null,
          moodTrend: null,
          lastMoodDate: null
        };
      }

      // Fetch recent mood tracking entries (last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

      const { data: moodEntries, error } = await supabase
        .from('senior_mood_tracking')
        .select('*')
        .eq('senior_id', seniorId)
        .gte('recorded_at', sevenDaysAgo.toISOString())
        .order('recorded_at', { ascending: false })
        .limit(10);

      if (error) {
        console.error('Error fetching wellness data:', error);
        throw error;
      }

      if (!moodEntries || moodEntries.length === 0) {
        return {
          latestMood: null,
          averageSleepHours: null,
          latestActivityLevel: null,
          moodTrend: null,
          lastMoodDate: null
        };
      }

      // Get latest entry
      const latest = moodEntries[0];

      // Calculate average sleep hours
      const sleepEntries = moodEntries.filter(e => e.sleep_hours != null);
      const averageSleepHours = sleepEntries.length > 0
        ? sleepEntries.reduce((sum, e) => sum + (e.sleep_hours || 0), 0) / sleepEntries.length
        : null;

      // Calculate mood trend (compare first half vs second half of entries)
      let moodTrend: 'improving' | 'stable' | 'declining' | null = null;
      if (moodEntries.length >= 3) {
        const moodToScore = { 'great': 3, 'okay': 2, 'down': 1 };
        const half = Math.floor(moodEntries.length / 2);
        const recentEntries = moodEntries.slice(0, half);
        const olderEntries = moodEntries.slice(half);
        
        const recentAvg = recentEntries.reduce((sum, e) => 
          sum + (moodToScore[e.mood_level as keyof typeof moodToScore] || 2), 0) / recentEntries.length;
        const olderAvg = olderEntries.reduce((sum, e) => 
          sum + (moodToScore[e.mood_level as keyof typeof moodToScore] || 2), 0) / olderEntries.length;
        
        if (recentAvg > olderAvg + 0.3) moodTrend = 'improving';
        else if (recentAvg < olderAvg - 0.3) moodTrend = 'declining';
        else moodTrend = 'stable';
      }

      return {
        latestMood: latest.mood_level as 'great' | 'okay' | 'down',
        averageSleepHours,
        latestActivityLevel: latest.activity_level || null,
        moodTrend,
        lastMoodDate: latest.recorded_at
      };
    },
    enabled: !!seniorId
  });

  return {
    wellnessStats: wellnessStats || {
      latestMood: null,
      averageSleepHours: null,
      latestActivityLevel: null,
      moodTrend: null,
      lastMoodDate: null
    },
    isLoading
  };
}
