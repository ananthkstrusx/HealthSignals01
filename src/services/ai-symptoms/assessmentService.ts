
import { supabase } from '@/integrations/supabase/client';
import type { AISymptomAnalysis } from './types';

export class SymptomAssessmentService {
  static async saveSymptomAssessment(assessment: {
    user_id: string;
    category: string;
    symptoms: any;
    assessment_date: string;
    ai_analysis: any; // Enhanced to support PyTorch Medalpaca fields
  }) {
    try {
      const { data, error } = await supabase
        .from('symptom_assessments')
        .insert({
          user_id: assessment.user_id,
          category: assessment.category,
          symptoms: assessment.symptoms,
          assessment_date: assessment.assessment_date,
          condition_name: assessment.ai_analysis.condition_name,
          percentage_match: assessment.ai_analysis.confidence_score,
          result: assessment.ai_analysis.urgency_level,
          recommendation: Array.isArray(assessment.ai_analysis.followup_recommendations)
            ? assessment.ai_analysis.followup_recommendations.join('; ')
            : String(assessment.ai_analysis.followup_recommendations ?? ''),
          ai_recommendation: `PyTorch Medalpaca Analysis: ${assessment.ai_analysis.condition_name} (${assessment.ai_analysis.confidence_score}% confidence)${assessment.ai_analysis.pytorch_enhanced ? ' - Enhanced by PyTorch neural networks' : ''}`,

          // Enhanced fields for PyTorch Medalpaca
          ai_model: assessment.ai_analysis.pytorch_enhanced === true ? 'pytorch-medalpaca-enhanced' : 'medalpaca-enhanced',
          enhanced_analysis: !!assessment.ai_analysis.enhanced_analysis,
          confidence_score: assessment.ai_analysis.confidence_score,
          severity_score: assessment.ai_analysis.severity_score,
          urgency_level: assessment.ai_analysis.urgency_level,
          icd_codes: Array.isArray(assessment.ai_analysis.icd_codes)
            ? assessment.ai_analysis.icd_codes : [String(assessment.ai_analysis.icd_codes ?? '')],
          differential_diagnoses: Array.isArray(assessment.ai_analysis.differential_diagnoses)
            ? assessment.ai_analysis.differential_diagnoses : [],
          risk_factors: Array.isArray(assessment.ai_analysis.risk_factors)
            ? assessment.ai_analysis.risk_factors : [],
          followup_recommendations: Array.isArray(assessment.ai_analysis.followup_recommendations)
            ? assessment.ai_analysis.followup_recommendations : [],
          self_care_guidance: Array.isArray(assessment.ai_analysis.self_care_guidance)
            ? assessment.ai_analysis.self_care_guidance : [],
          when_to_seek_care: Array.isArray(assessment.ai_analysis.when_to_seek_care)
            ? assessment.ai_analysis.when_to_seek_care : [],
          prevention_tips: Array.isArray(assessment.ai_analysis.prevention_tips)
            ? assessment.ai_analysis.prevention_tips : [],
          emergency_indicators: Array.isArray(assessment.ai_analysis.emergency_indicators)
            ? assessment.ai_analysis.emergency_indicators : [],
          
          // Store PyTorch-specific metadata in a JSON field for future expansion
          metadata: {
            pytorch_enhanced: assessment.ai_analysis.pytorch_enhanced || false,
            neural_correlates: assessment.ai_analysis.neural_correlates || {},
            medalpaca_reasoning: assessment.ai_analysis.medalpaca_reasoning || '',
            analysis_version: 'pytorch_medalpaca_v2.1',
            enhancement_timestamp: new Date().toISOString(),
            medical_guidance_confidence: assessment.ai_analysis.medical_guidance_confidence || 0,
            self_identification_support: assessment.ai_analysis.self_identification_support || {},
          },
        })
        .select()
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error saving PyTorch Medalpaca symptom assessment:', error);
      throw error;
    }
  }

  // Get enhanced symptom assessment by ID
  static async getSymptomAssessment(assessmentId: string) {
    try {
      const { data, error } = await supabase
        .from('symptom_assessments')
        .select('*')
        .eq('id', assessmentId)
        .single();

      if (error) throw error;
      return data;
    } catch (error) {
      console.error('Error fetching symptom assessment:', error);
      throw error;
    }
  }

  // Get all assessments for a user with enhanced PyTorch data
  static async getUserAssessments(userId: string) {
    try {
      const { data, error } = await supabase
        .from('symptom_assessments')
        .select('*')
        .eq('user_id', userId)
        .order('assessment_date', { ascending: false });

      if (error) throw error;
      return data || [];
    } catch (error) {
      console.error('Error fetching user assessments:', error);
      return [];
    }
  }
}
