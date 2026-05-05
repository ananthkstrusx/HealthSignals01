
import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

export interface RiskAnalysis {
  id: string;
  user_id: string;
  vitals_reading_id?: string;
  biomarkers_reading_id?: string;
  analysis_date: string;
  cardiovascular_risk_score: number;
  cardiovascular_risk_level: string;
  diabetes_risk_score: number;
  diabetes_risk_level: string;
  metabolic_risk_score: number;
  metabolic_risk_level: string;
  hypertension_risk_score: number;
  hypertension_risk_level: string;
  overall_health_risk_score: number;
  overall_health_risk_level: string;
  risk_factors: Record<string, any>;
  clinical_recommendations: string[];
  lifestyle_recommendations: string[];
  follow_up_recommendations: string[];
  confidence_breakdown: Record<string, any>;
  model_version: string;
  created_at: string;
  updated_at: string;
}

export const useRiskAnalysis = (userId?: string) => {
  const [analyses, setAnalyses] = useState<RiskAnalysis[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();

  const fetchAnalyses = useCallback(async () => {
    if (!userId) {
      setIsLoading(false);
      return;
    }

    try {
      const { data, error } = await supabase
        .from('comprehensive_risk_analysis')
        .select('*')
        .eq('user_id', userId)
        .order('analysis_date', { ascending: false });

      if (error) {
        console.error('Error fetching risk analyses:', error);
        toast({
          title: "Error",
          description: "Failed to load risk analyses",
          variant: "destructive"
        });
        return;
      }

      // Convert the Supabase data to our expected format
      const formattedData: RiskAnalysis[] = (data || []).map(item => ({
        ...item,
        risk_factors: (item.risk_factors as Record<string, any>) || {},
        confidence_breakdown: (item.confidence_breakdown as Record<string, any>) || {}
      }));

      setAnalyses(formattedData);
    } catch (error) {
      console.error('Error in fetchAnalyses:', error);
    } finally {
      setIsLoading(false);
    }
  }, [userId, toast]);

  const addAnalysis = useCallback(async (analysisData: Partial<RiskAnalysis>) => {
    if (!userId) return false;

    try {
      const newAnalysis = {
        user_id: userId,
        analysis_date: new Date().toISOString(),
        cardiovascular_risk_score: analysisData.cardiovascular_risk_score || 25.5,
        cardiovascular_risk_level: analysisData.cardiovascular_risk_level || 'Low',
        diabetes_risk_score: analysisData.diabetes_risk_score || 15.2,
        diabetes_risk_level: analysisData.diabetes_risk_level || 'Low',
        metabolic_risk_score: analysisData.metabolic_risk_score || 30.1,
        metabolic_risk_level: analysisData.metabolic_risk_level || 'Moderate',
        hypertension_risk_score: analysisData.hypertension_risk_score || 20.7,
        hypertension_risk_level: analysisData.hypertension_risk_level || 'Low',
        overall_health_risk_score: analysisData.overall_health_risk_score || 22.9,
        overall_health_risk_level: analysisData.overall_health_risk_level || 'Low',
        risk_factors: analysisData.risk_factors || {},
        clinical_recommendations: analysisData.clinical_recommendations || [],
        lifestyle_recommendations: analysisData.lifestyle_recommendations || [],
        follow_up_recommendations: analysisData.follow_up_recommendations || [],
        confidence_breakdown: analysisData.confidence_breakdown || {},
        model_version: analysisData.model_version || 'v2.1',
        vitals_reading_id: analysisData.vitals_reading_id,
        biomarkers_reading_id: analysisData.biomarkers_reading_id
      };

      const { data, error } = await supabase
        .from('comprehensive_risk_analysis')
        .insert([newAnalysis])
        .select()
        .single();

      if (error) {
        console.error('Error adding risk analysis:', error);
        toast({
          title: "Error",
          description: "Failed to save risk analysis",
          variant: "destructive"
        });
        return false;
      }

      // Format the returned data
      const formattedData: RiskAnalysis = {
        ...data,
        risk_factors: (data.risk_factors as Record<string, any>) || {},
        confidence_breakdown: (data.confidence_breakdown as Record<string, any>) || {}
      };

      setAnalyses(prev => [formattedData, ...prev]);
      toast({
        title: "Success",
        description: "Risk analysis saved successfully"
      });
      return true;
    } catch (error) {
      console.error('Error in addAnalysis:', error);
      return false;
    }
  }, [userId, toast]);

  useEffect(() => {
    fetchAnalyses();
  }, [fetchAnalyses]);

  return {
    analyses,
    isLoading,
    addAnalysis,
    refetchAnalyses: fetchAnalyses
  };
};
