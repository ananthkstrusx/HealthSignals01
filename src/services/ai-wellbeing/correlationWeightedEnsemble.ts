import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

export interface AIModuleScore {
  score: number;
  confidence: number;
  available: boolean;
  module_name: string;
  display_name?: string;
}

export interface ClinicalModuleScore {
  score: number;
  weight: number;
  data_type: string;
}

export interface CorrelationWeightedResult {
  overall_score: number;
  risk_level: 'Low' | 'Medium' | 'High' | 'Critical';
  score_category: string;
  ai_module_scores: Record<string, any>;
  clinical_module_scores: Record<string, any>;
  weighted_contributions: Record<string, any>;
  correlation_adjustments: Record<string, any>;
  personalized_insights: string[];
  improvement_recommendations: string[];
  execution_id: string;
  calculation_metadata: Record<string, any>;
}

export class CorrelationWeightedEnsembleService {
  private static async checkAuthorizedAccess(): Promise<boolean> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user?.id) return false;
    
    // SECURITY FIX: Use server-validated role check
    const { data, error } = await supabase
      .rpc('is_super_user');
    
    if (error) {
      console.error('Error checking authorization:', error);
      return false;
    }
    
    return data === true;
  }

  static async calculateAIWellbeingScore(
    userId: string,
    aiModules: Record<string, AIModuleScore>,
    clinicalData?: Record<string, ClinicalModuleScore>
  ): Promise<CorrelationWeightedResult> {
    try {
      console.log('🧮 Starting AI Wellbeing Score calculation for user:', userId);
      console.log('📊 Available AI modules:', Object.keys(aiModules).filter(k => aiModules[k].available));
      
      // Call LangGraph agent edge function
      const { data, error } = await supabase.functions.invoke('ai-wellbeing-langgraph-agent', {
        body: {
          userId,
          services: aiModules,
          clinicalData
        }
      });

      if (error) {
        console.error('❌ Edge function invocation error:', error);
        throw new Error(`LangGraph execution failed: ${JSON.stringify(error)}`);
      }

      if (!data) {
        console.error('❌ No data returned from edge function');
        throw new Error('No response data from LangGraph agent');
      }

      console.log('✅ Edge function response:', data);

      if (!data.success) {
        console.error('❌ Edge function returned error:', data.error);
        throw new Error(data.error || 'AI Wellbeing Score calculation failed');
      }

      const result = {
        overall_score: data.ai_wellbeing_score,
        risk_level: data.risk_level,
        score_category: data.score_category,
        ai_module_scores: data.ai_module_scores || {},
        clinical_module_scores: data.clinical_module_scores || {},
        weighted_contributions: data.weighted_contributions || {},
        correlation_adjustments: data.correlation_adjustments || {},
        personalized_insights: data.insights || [],
        improvement_recommendations: data.recommendations || [],
        execution_id: data.execution_id,
        calculation_metadata: data.calculation_metadata || {}
      };

      console.log('✅ AI Wellbeing Score calculated successfully:', result.overall_score);
      return result;
    } catch (error) {
      console.error('❌ Correlation-weighted ensemble calculation error:', error);
      console.error('Error details:', {
        message: error instanceof Error ? error.message : 'Unknown error',
        stack: error instanceof Error ? error.stack : undefined,
        error
      });
      throw error;
    }
  }

  static async fetchCorrelationCoefficients(): Promise<Record<string, any> | null> {
    // Restricted access for proprietary formulae
    const hasAccess = await this.checkAuthorizedAccess();
    if (!hasAccess) {
      console.warn('Unauthorized access to correlation coefficients');
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('ai_wellbeing_correlation_coefficients')
        .select('*');

      if (error) throw error;
      
      const coefficients = {};
      data?.forEach(coeff => {
        coefficients[coeff.module_name] = {
          base_weight: coeff.base_weight,
          correlation_coefficient: coeff.correlation_coefficient,
          dynamic_weight: coeff.base_weight * coeff.correlation_coefficient,
          last_updated: coeff.last_updated
        };
      });

      return coefficients;
    } catch (error) {
      console.error('Error fetching correlation coefficients:', error);
      return null;
    }
  }

  static async updateCorrelationCoefficient(
    moduleName: string,
    newCorrelation: number,
    validationStudies?: Record<string, any>
  ): Promise<boolean> {
    // Restricted access for proprietary formulae
    const hasAccess = await this.checkAuthorizedAccess();
    if (!hasAccess) {
      throw new Error('Unauthorized: Access restricted to authorized personnel only');
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from('ai_wellbeing_correlation_coefficients')
        .update({
          correlation_coefficient: newCorrelation,
          validation_studies: validationStudies || {},
          updated_by: user?.id,
          last_updated: new Date().toISOString()
        })
        .eq('module_name', moduleName);

      if (error) throw error;
      return true;
    } catch (error) {
      console.error('Error updating correlation coefficient:', error);
      throw error;
    }
  }

  static async getLatestExecution(userId: string): Promise<Record<string, any> | null> {
    try {
      const { data, error } = await supabase
        .from('ai_wellbeing_langgraph_executions')
        .select('*')
        .eq('user_id', userId)
        .eq('execution_status', 'completed')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error fetching latest execution:', error);
      return null;
    }
  }

  static normalizeScore(value: number, minValue: number, maxValue: number): number {
    if (maxValue <= minValue) return 50; // Default if invalid range
    return Math.max(0, Math.min(100, ((value - minValue) / (maxValue - minValue)) * 100));
  }

  static getRiskLevel(score: number): 'Low' | 'Medium' | 'High' | 'Critical' {
    if (score >= 80) return 'Low';
    if (score >= 60) return 'Medium';
    if (score >= 40) return 'High';
    return 'Critical';
  }

  static getScoreCategory(score: number): string {
    if (score >= 90) return 'Excellent';
    if (score >= 80) return 'Good';
    if (score >= 70) return 'Fair';
    if (score >= 60) return 'Poor';
    return 'Critical';
  }

  // Patient-facing explanation generator
  static generatePatientExplanation(result: CorrelationWeightedResult): string {
    const { overall_score, score_category, risk_level } = result;
    
    let explanation = `Your Wellbeing Score is ${overall_score}, which means ${score_category}. `;
    
    if (result.personalized_insights.length > 0) {
      explanation += result.personalized_insights[0] + ' ';
    }
    
    if (result.improvement_recommendations.length > 0) {
      explanation += `A simple step to improve: ${result.improvement_recommendations[0]}`;
    }
    
    return explanation;
  }
}