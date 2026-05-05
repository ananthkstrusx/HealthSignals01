
import { supabase } from '@/integrations/supabase/client';
import type { SymptomAnalysisRequest, AISymptomAnalysis } from './types';
import { secureLog } from '@/utils/secureLogger';

export class SymptomAnalysisService {
  // Analyze symptoms using Google Gemini free tier via Supabase edge function
  static async analyzeSymptoms(request: SymptomAnalysisRequest): Promise<AISymptomAnalysis> {
    const startTime = Date.now();
    
    try {
      secureLog.log('Calling analyze-symptoms edge function');
      
      // Call Supabase edge function for symptom analysis
      const { data, error } = await supabase.functions.invoke('analyze-symptoms', {
        body: {
          symptoms: request.symptoms,
          additionalInfo: request.additionalInfo,
        },
      });

      if (error) {
        secureLog.error('Supabase function error:', error);
        throw new Error(`Failed to analyze symptoms: ${error.message}`);
      }

      if (!data) {
        throw new Error('No response data from symptom analysis');
      }

      secureLog.log('Symptom analysis completed successfully');
      
      const processingTime = Date.now() - startTime;

      // Store analysis history with user_id if available
      if (request.additionalInfo?.age) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await this.storeAnalysisHistory({
            user_id: user.id,
            ai_model: 'gemini-pro-free',
            input_symptoms: request.symptoms,
            ai_response: data,
            processing_time_ms: processingTime,
            confidence_score: data.confidence_score,
          });
        }
      }

      return data as AISymptomAnalysis;
    } catch (error) {
      secureLog.error('Error analyzing symptoms:', error);
      throw error;
    }
  }

  // Store analysis in history for tracking
  static async storeAnalysisHistory(analysis: {
    user_id: string;
    ai_model: string;
    input_symptoms: string[];
    ai_response: any;
    processing_time_ms: number;
    confidence_score: number;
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
        });

      if (error) throw error;
    } catch (error) {
      secureLog.error('Error storing analysis history:', error);
    }
  }
}
