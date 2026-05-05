
import { supabase } from '@/integrations/supabase/client';
import { ProprietaryAnalysisService } from './proprietaryAnalysisService';
import type { SymptomAnalysisRequest, PyTorchMedalpacaAnalysisResult } from './types';

export class EnhancedPyTorchMedalpacaService {
  // Enhanced analysis with all 7 proprietary features
  static async performProprietaryAnalysis(request: SymptomAnalysisRequest): Promise<PyTorchMedalpacaAnalysisResult> {
    const startTime = Date.now();
    
    try {
      console.log('Calling proprietary symptoms analyzer with enhanced features:', request);
      
      // Call the PyTorch-MedAlpaca enhanced edge function
      const { data, error } = await supabase.functions.invoke('pytorch-medalpaca-symptoms', {
        body: {
          symptoms: request.symptoms,
          additionalInfo: request.additionalInfo,
          analysisType: 'proprietary_enhanced_comprehensive',
          enableProprietaryFeatures: true,
        },
      });

      if (error) {
        console.error('Supabase function error:', error);
        throw new Error(`Failed to analyze symptoms with Proprietary Analyzer: ${error.message}`);
      }

      if (!data) {
        throw new Error('No response data from Proprietary Symptoms Analyzer');
      }

      console.log('Proprietary Symptoms Analyzer response:', data);
      
      const processingTime = Date.now() - startTime;

      // Create enhanced result with all proprietary features
      const enhancedResult: PyTorchMedalpacaAnalysisResult = {
        condition_name: data.condition_name || "Proprietary Analysis Result",
        confidence_score: Math.min(Math.max(data.confidence_score || 50, 0), 100),
        icd_codes: Array.isArray(data.icd_codes) ? data.icd_codes : ["R06.9"],
        differential_diagnoses: Array.isArray(data.differential_diagnoses) ? data.differential_diagnoses : [],
        severity_score: Math.min(Math.max(data.severity_score || 5, 1), 10),
        urgency_level: ['low', 'medium', 'high', 'emergency'].includes(data.urgency_level) 
          ? data.urgency_level : 'medium',
        risk_factors: Array.isArray(data.risk_factors) ? data.risk_factors : [],
        followup_recommendations: Array.isArray(data.followup_recommendations) 
          ? data.followup_recommendations : ["Consult healthcare provider"],
        emergency_indicators: Array.isArray(data.emergency_indicators) 
          ? data.emergency_indicators : [],
        self_care_guidance: Array.isArray(data.self_care_guidance) 
          ? data.self_care_guidance : ["Monitor symptoms", "Rest as needed"],
        when_to_seek_care: Array.isArray(data.when_to_seek_care) 
          ? data.when_to_seek_care : ["If symptoms worsen"],
        prevention_tips: Array.isArray(data.prevention_tips) 
          ? data.prevention_tips : ["Maintain healthy lifestyle"],
        pytorch_enhanced: true,
        neural_correlates: data.neural_correlates || {
          pattern_confidence: (data.confidence_score || 50) / 100,
          feature_importance: ["proprietary_pattern_recognition", "medalpaca_clinical_correlation"],
          neural_network_version: "proprietary_pytorch_medalpaca_v3.0"
        },
        medalpaca_reasoning: data.medalpaca_reasoning || "Proprietary PyTorch-MedAlpaca analysis provides comprehensive symptom assessment with enhanced features.",
        medical_guidance_confidence: data.medical_guidance_confidence || data.confidence_score || 75,
        self_identification_support: data.self_identification_support || {
          symptom_matching_accuracy: data.confidence_score || 75,
          condition_likelihood_breakdown: data.differential_diagnoses?.map(d => 
            `${d.condition}: ${d.probability}% likelihood`
          ) || [],
          patient_education_points: data.self_care_guidance || []
        }
      };

      // Apply all 7 proprietary enhancements
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        // 1. Scientific Wellbeing Layer™
        const wellbeingScore = await ProprietaryAnalysisService.calculateScientificWellbeingScore(enhancedResult, user.id);
        
        // 2. Longitudinal Symptom Graphs with Temporal Memory
        const temporalPatterns = await ProprietaryAnalysisService.getTemporalSymptomPatterns(user.id, request.symptoms);
        
        // 3. Multimodal Symptom Validation Engine™
        const multimodalValidation = await ProprietaryAnalysisService.performMultimodalValidation(enhancedResult, user.id);
        
        // 4. Agentic Symptom Resolver (ASR)
        const agenticQuestions = await ProprietaryAnalysisService.generateAgenticQuestions(enhancedResult, request.symptoms);
        
        // 5. SDOH Integration
        const sdohEnriched = await ProprietaryAnalysisService.enrichWithSDOH(enhancedResult, user.id);
        
        // 6. Causal Reasoning for Rare Disease Detection
        const causalReasoning = await ProprietaryAnalysisService.performCausalReasoning(enhancedResult, request.symptoms);
        
        // 7. Create Follow-up Nudges and Rewards
        await ProprietaryAnalysisService.createFollowUpNudges(enhancedResult, user.id);

        // Enhance the result with proprietary features
        const proprietaryEnhanced = {
          ...sdohEnriched,
          scientific_wellbeing_score: wellbeingScore,
          temporal_patterns: temporalPatterns,
          multimodal_validation: multimodalValidation,
          agentic_questions: agenticQuestions,
          causal_reasoning: causalReasoning,
          proprietary_features: {
            scientific_wellbeing_enabled: true,
            temporal_memory_enabled: true,
            multimodal_validation_enabled: true,
            agentic_resolver_enabled: true,
            sdoh_integration_enabled: true,
            causal_reasoning_enabled: true,
            nudging_system_enabled: true
          }
        };

        // Store enhanced analysis history
        await this.storeProprietaryAnalysisHistory({
          user_id: user.id,
          ai_model: 'proprietary-pytorch-medalpaca-v3',
          input_symptoms: request.symptoms,
          ai_response: proprietaryEnhanced,
          processing_time_ms: processingTime,
          confidence_score: enhancedResult.confidence_score,
          guidance_provided: enhancedResult.self_care_guidance || [],
          pytorch_enhanced: true,
          neural_correlates: enhancedResult.neural_correlates,
          proprietary_features: proprietaryEnhanced.proprietary_features
        });

        return proprietaryEnhanced;
      }

      return enhancedResult;
    } catch (error) {
      console.error('Error in Proprietary Symptoms Analyzer:', error);
      throw error;
    }
  }

  // Store proprietary analysis with comprehensive metadata
  static async storeProprietaryAnalysisHistory(analysis: {
    user_id: string;
    ai_model: string;
    input_symptoms: string[];
    ai_response: any;
    processing_time_ms: number;
    confidence_score: number;
    guidance_provided: string[];
    pytorch_enhanced: boolean;
    neural_correlates: any;
    proprietary_features: any;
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
            pytorch_enhanced: analysis.pytorch_enhanced,
            neural_correlates: analysis.neural_correlates,
            enhanced_analysis: true,
            proprietary_analyzer_version: "3.0",
            analysis_timestamp: new Date().toISOString(),
            proprietary_features: analysis.proprietary_features,
            scientific_wellbeing_enabled: true,
            temporal_memory_enabled: true,
            multimodal_validation_enabled: true,
            agentic_resolver_enabled: true,
            sdoh_integration_enabled: true,
            causal_reasoning_enabled: true,
            nudging_system_enabled: true
          },
        });

      if (error) {
        console.error('Error storing proprietary analysis:', error);
        throw error;
      }
    } catch (error) {
      console.error('Error storing proprietary analysis history:', error);
    }
  }
}
