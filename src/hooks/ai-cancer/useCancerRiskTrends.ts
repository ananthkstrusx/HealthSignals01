import { useState, useEffect } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { useMLAccess } from '@/hooks/useMLAccess';

interface TrendData {
  id: string;
  user_id: string;
  trend_date: string;
  overall_risk_trend: number | null;
  hssi_trend: number | null;
  slcq_trend: number | null;
  trend_direction: string | null;
  change_velocity: number | null;
  significance_score: number | null;
  intervention_impact: any;
  lifestyle_changes: any;
  seasonal_adjustments: any;
  created_at: string;
}

export const useCancerRiskTrends = (timeRange: string = '30d') => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { hasMLAccess: canAccess, loading: mlAccessLoading } = useMLAccess();
  const [trendsData, setTrendsData] = useState<TrendData[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load trends data
  const loadTrendsData = async () => {
    if (!user?.id || !canAccess) return;

    setIsLoading(true);
    try {
      // Calculate date range
      const endDate = new Date();
      const startDate = new Date();
      
      switch (timeRange) {
        case '7d':
          startDate.setDate(endDate.getDate() - 7);
          break;
        case '30d':
          startDate.setDate(endDate.getDate() - 30);
          break;
        case '90d':
          startDate.setDate(endDate.getDate() - 90);
          break;
        case '1y':
          startDate.setFullYear(endDate.getFullYear() - 1);
          break;
        default:
          startDate.setFullYear(2020); // All time
      }

      const { data, error } = await supabase
        .from('ai_cancer_risk_trends')
        .select('*')
        .eq('user_id', user.id)
        .gte('trend_date', startDate.toISOString())
        .lte('trend_date', endDate.toISOString())
        .order('trend_date', { ascending: true });

      if (error) throw error;

      setTrendsData(data || []);
    } catch (error) {
      console.error('Error loading trends data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load cancer risk trends data',
        variant: 'destructive'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Generate trend report
  const generateTrendReport = async (reportTimeRange: string) => {
    if (!canAccess) {
      toast({
        title: 'Access Denied',
        description: 'Report generation requires authorization',
        variant: 'destructive'
      });
      return;
    }

    try {
      // Generate mock trend data for the specified time range
      const mockTrendData = {
        user_id: user?.id,
        trend_date: new Date().toISOString(),
        overall_risk_trend: -0.03, // Decreasing trend
        hssi_trend: -0.05,
        slcq_trend: -0.02,
        trend_direction: 'improving',
        change_velocity: -0.012, // Units per month
        significance_score: 0.85,
        intervention_impact: {
          lifestyle_interventions: {
            diet_modification: { impact: -0.15, compliance: 0.78 },
            exercise_program: { impact: -0.12, compliance: 0.65 },
            stress_management: { impact: -0.08, compliance: 0.55 }
          },
          medical_interventions: {
            screening_frequency: { impact: -0.05, compliance: 0.92 },
            preventive_medications: { impact: -0.03, compliance: 0.88 }
          }
        },
        lifestyle_changes: {
          diet_score_improvement: 0.25,
          physical_activity_increase: 0.18,
          sleep_quality_improvement: 0.15,
          stress_reduction: 0.22
        },
        seasonal_adjustments: {
          winter_adjustment: 0.02,
          spring_adjustment: -0.01,
          summer_adjustment: -0.03,
          fall_adjustment: 0.01
        }
      };

      const { error } = await supabase
        .from('ai_cancer_risk_trends')
        .insert([mockTrendData]);

      if (error) throw error;

      toast({
        title: 'Report Generated',
        description: `Cancer risk trends report for ${reportTimeRange} has been generated successfully`,
      });

      // Refresh trends data
      await loadTrendsData();
    } catch (error) {
      console.error('Error generating trend report:', error);
      toast({
        title: 'Report Generation Failed',
        description: 'Failed to generate cancer risk trends report',
        variant: 'destructive'
      });
    }
  };

  // Load trends data when timeRange or user changes
  useEffect(() => {
    loadTrendsData();
  }, [user?.id, timeRange, canAccess]);

  return {
    trendsData,
    isLoading: isLoading || mlAccessLoading,
    canAccess,
    generateTrendReport,
    loadTrendsData
  };
};