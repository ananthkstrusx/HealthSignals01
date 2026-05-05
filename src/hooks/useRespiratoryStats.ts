import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface RespiratoryStats {
  totalPatients: number;
  totalSessions: number;
  averageQualityScore: number;
  highRiskCases: number;
  recentSessions: number;
}

export const useRespiratoryStats = () => {
  const { user } = useAuth();

  const { data: stats, isLoading, error } = useQuery({
    queryKey: ['respiratory-stats', user?.id],
    queryFn: async (): Promise<RespiratoryStats> => {
      if (!user?.id) {
        return {
          totalPatients: 0,
          totalSessions: 0,
          averageQualityScore: 0,
          highRiskCases: 0,
          recentSessions: 0
        };
      }

      // Get patient count
      const { count: patientCount } = await supabase
        .from('respiratory_patients')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id);

      // Get session stats
      const { data: sessions } = await supabase
        .from('respiratory_sessions')
        .select('quality_score, session_date')
        .eq('user_id', user.id);

      // Get high risk cases
      const { count: highRiskCount } = await supabase
        .from('respiratory_ai_results')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('risk_level', 'high');

      // Calculate stats
      const totalSessions = sessions?.length || 0;
      const qualityScores = sessions?.filter(s => s.quality_score != null).map(s => s.quality_score) || [];
      const averageQuality = qualityScores.length > 0 
        ? qualityScores.reduce((a, b) => a + (b || 0), 0) / qualityScores.length 
        : 0;

      // Recent sessions (last 7 days)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
      const recentCount = sessions?.filter(s => new Date(s.session_date) >= sevenDaysAgo).length || 0;

      return {
        totalPatients: patientCount || 0,
        totalSessions,
        averageQualityScore: Math.round(averageQuality * 10) / 10,
        highRiskCases: highRiskCount || 0,
        recentSessions: recentCount
      };
    },
    enabled: !!user?.id
  });

  return {
    stats: stats || {
      totalPatients: 0,
      totalSessions: 0,
      averageQualityScore: 0,
      highRiskCases: 0,
      recentSessions: 0
    },
    isLoading,
    error
  };
};
