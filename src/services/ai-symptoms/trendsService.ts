
import { supabase } from '@/integrations/supabase/client';
import type { SymptomTrend } from './types';

export class SymptomTrendsService {
  // Get symptom trends for a user
  static async getSymptomTrends(userId: string): Promise<SymptomTrend[]> {
    try {
      const { data, error } = await supabase
        .from('symptom_trends')
        .select('*')
        .eq('user_id', userId)
        .order('total_occurrences', { ascending: false });

      if (error) throw error;
      
      // Type cast and validate the severity_trend field
      return (data || []).map(trend => ({
        ...trend,
        severity_trend: ['improving', 'worsening', 'stable'].includes(trend.severity_trend) 
          ? trend.severity_trend as 'improving' | 'worsening' | 'stable'
          : 'stable'
      }));
    } catch (error) {
      console.error('Error fetching symptom trends:', error);
      return [];
    }
  }

  // Get symptom insights using the database function
  static async getSymptomInsights(userId: string) {
    try {
      const { data, error } = await supabase
        .rpc('get_symptom_insights', { p_user_id: userId });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching symptom insights:', error);
      return [];
    }
  }

  // Get analysis history for tracking AI model usage
  static async getAnalysisHistory(userId: string) {
    try {
      const { data, error } = await supabase
        .from('symptom_analysis_history')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching analysis history:', error);
      return [];
    }
  }

  // Get insights about Medalpaca vs standard AI usage
  static async getAIModelInsights(userId: string) {
    try {
      const { data, error } = await supabase
        .from('symptom_analysis_history')
        .select('ai_model, confidence_score, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      const insights = {
        totalAnalyses: data?.length || 0,
        medalpacaUsage: data?.filter(d => d.ai_model === 'medalpaca-enhanced').length || 0,
        standardUsage: data?.filter(d => d.ai_model !== 'medalpaca-enhanced').length || 0,
        averageConfidence: data?.reduce((acc, curr) => acc + (curr.confidence_score || 0), 0) / (data?.length || 1) || 0
      };

      return insights;
    } catch (error) {
      console.error('Error fetching AI model insights:', error);
      return {
        totalAnalyses: 0,
        medalpacaUsage: 0,
        standardUsage: 0,
        averageConfidence: 0
      };
    }
  }
}
