import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface WoundStats {
  activePatients: number;
  totalSessions: number;
  sessionsToday: number;
  healingRate: number;
  highRiskCount: number;
  newPatientsThisWeek: number;
}

export const useWoundStats = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['wound-stats', user?.id],
    queryFn: async (): Promise<WoundStats> => {
      if (!user?.id) {
        return {
          activePatients: 0,
          totalSessions: 0,
          sessionsToday: 0,
          healingRate: 0,
          highRiskCount: 0,
          newPatientsThisWeek: 0,
        };
      }

      const today = new Date().toISOString().split('T')[0];
      const weekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

      // Fetch all stats in parallel
      const [
        patientsResult,
        sessionsResult,
        sessionsTodayResult,
        aiResultsResult,
        newPatientsResult,
      ] = await Promise.all([
        // Total active patients
        supabase
          .from('wound_patients')
          .select('id, comorbidities', { count: 'exact' })
          .eq('user_id', user.id),
        // Total sessions
        supabase
          .from('wound_sessions')
          .select('id', { count: 'exact' })
          .eq('user_id', user.id),
        // Sessions today
        supabase
          .from('wound_sessions')
          .select('id', { count: 'exact' })
          .eq('user_id', user.id)
          .gte('session_timestamp', today),
        // AI results for healing rate calculation
        supabase
          .from('wound_ai_results')
          .select('healing_trajectory, infection_risk_score'),
        // New patients this week
        supabase
          .from('wound_patients')
          .select('id', { count: 'exact' })
          .eq('user_id', user.id)
          .gte('created_at', weekAgo),
      ]);

      // Calculate high risk count based on comorbidities
      const patients = patientsResult.data || [];
      const highRiskCount = patients.filter((p: any) => {
        const comorbidities = p.comorbidities || {};
        const count = Object.values(comorbidities).filter(Boolean).length;
        return count >= 2 || (comorbidities.diabetes && comorbidities.pad);
      }).length;

      // Calculate healing rate from AI results
      const aiResults = aiResultsResult.data || [];
      const goodHealingCount = aiResults.filter(
        (r: any) => r.healing_trajectory === 'good' || r.healing_trajectory === 'moderate'
      ).length;
      const healingRate = aiResults.length > 0 
        ? Math.round((goodHealingCount / aiResults.length) * 100) 
        : 0;

      return {
        activePatients: patientsResult.count || 0,
        totalSessions: sessionsResult.count || 0,
        sessionsToday: sessionsTodayResult.count || 0,
        healingRate,
        highRiskCount,
        newPatientsThisWeek: newPatientsResult.count || 0,
      };
    },
    enabled: !!user?.id,
    staleTime: 30000, // 30 seconds
  });
};
