
import { supabase } from '@/integrations/supabase/client';
import type { SymptomAnalysisRequest, AISymptomAnalysis } from './types';
import { secureLog } from '@/utils/secureLogger';

export class MedalpacaService {
  // Enhanced symptom analysis using Medalpaca's medical knowledge
  static async analyzeSymptomsWithMedalpaca(request: SymptomAnalysisRequest): Promise<AISymptomAnalysis> {
    const startTime = Date.now();
    
    try {
      secureLog.log('Calling medalpaca-symptoms edge function');
      
      // Call Supabase edge function for Medalpaca-enhanced symptom analysis
      const { data, error } = await supabase.functions.invoke('medalpaca-symptoms', {
        body: {
          symptoms: request.symptoms,
          additionalInfo: request.additionalInfo,
          analysisType: 'comprehensive',
          includeGuidance: true,
        },
      });

      if (error) {
        secureLog.error('Supabase function error:', error);
        throw new Error(`Failed to analyze symptoms with Medalpaca: ${error.message}`);
      }

      if (!data) {
        throw new Error('No response data from Medalpaca symptom analysis');
      }

      secureLog.log('Medalpaca symptom analysis completed successfully');
      
      const processingTime = Date.now() - startTime;

      // Store enhanced analysis history
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await this.storeEnhancedAnalysisHistory({
          user_id: user.id,
          ai_model: 'medalpaca-enhanced',
          input_symptoms: request.symptoms,
          ai_response: data,
          processing_time_ms: processingTime,
          confidence_score: data.confidence_score,
          guidance_provided: data.self_care_guidance || [],
        });
      }

      return data as AISymptomAnalysis;
    } catch (error) {
      secureLog.error('Error analyzing symptoms with Medalpaca:', error);
      throw error;
    }
  }

  // Store enhanced analysis with self-care guidance
  static async storeEnhancedAnalysisHistory(analysis: {
    user_id: string;
    ai_model: string;
    input_symptoms: string[];
    ai_response: any;
    processing_time_ms: number;
    confidence_score: number;
    guidance_provided: string[];
  }) {
    try {
      const { error } = await supabase
        .from('symptom_analysis_history')
        .insert({
          user_id: analysis.user_id,
          ai_model: analysis.ai_model,
          input_symptoms: analysis.input_symptoms,
          ai_response: analysis.ai_response,
          processing_time_ms: analysis.processing_time_ms,
          confidence_score: analysis.confidence_score,
          metadata: {
            guidance_provided: analysis.guidance_provided,
            enhanced_analysis: true,
          },
        });

      if (error) throw error;
    } catch (error) {
      secureLog.error('Error storing enhanced analysis history:', error);
    }
  }

  // Get personalized self-care recommendations
  static async getSelfCareGuidance(symptoms: string[], userProfile?: any): Promise<string[]> {
    try {
      const { data, error } = await supabase.functions.invoke('medalpaca-guidance', {
        body: {
          symptoms,
          userProfile,
          guidanceType: 'self_care',
        },
      });

      if (error) throw error;
      return data?.guidance || [];
    } catch (error) {
      secureLog.error('Error getting self-care guidance:', error);
      return [];
    }
  }
}
