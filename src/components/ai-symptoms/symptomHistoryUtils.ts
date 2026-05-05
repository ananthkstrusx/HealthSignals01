
import { format } from 'date-fns';
import type { PyTorchMedalpacaAnalysisResult } from '@/services/ai-symptoms/types';

export function arrayify(val: any): string[] {
  if (Array.isArray(val)) {
    return val.map(String);
  }
  if (typeof val === "string") {
    if (val.includes(";")) {
      return val.split(";").map(s => s.trim()).filter(Boolean);
    }
    return val.length > 0 ? [val] : [];
  }
  return [];
}

// Used to normalize fetched DB rows into a consistent enhanced assessment shape for the app
export function toEnhancedSymptomAssessment(item: any) {
  let processedSymptoms = {
    list: [],
    additionalNotes: undefined,
    severity: undefined,
    duration: undefined
  } as {
    list: string[];
    additionalNotes?: string;
    severity?: string;
    duration?: string;
  };

  if (item.symptoms) {
    if (typeof item.symptoms === 'object' && !Array.isArray(item.symptoms)) {
      if (item.symptoms.list && Array.isArray(item.symptoms.list)) {
        processedSymptoms.list = item.symptoms.list.map((s: any) => String(s));
      } else if (item.symptoms.list) {
        processedSymptoms.list = [String(item.symptoms.list)];
      } else {
        const symptomList = Object.values(item.symptoms);
        if (symptomList.length > 0) {
          processedSymptoms.list = symptomList.map((s: any) => String(s));
        }
      }
      if (item.symptoms.additionalNotes) processedSymptoms.additionalNotes = String(item.symptoms.additionalNotes);
      if (item.symptoms.severity) processedSymptoms.severity = String(item.symptoms.severity);
      if (item.symptoms.duration) processedSymptoms.duration = String(item.symptoms.duration);
    } else if (typeof item.symptoms === 'string') {
      processedSymptoms.list = [item.symptoms];
    } else if (Array.isArray(item.symptoms)) {
      processedSymptoms.list = item.symptoms.map((s: any) => String(s));
    }
  }

  // Handle enhanced fields/fallbacks
  const followup_recommendations = arrayify(
    item.followup_recommendations ?? item.recommendation ?? []
  );
  const self_care_guidance = "self_care_guidance" in item && Array.isArray(item.self_care_guidance)
    ? item.self_care_guidance
    : [];
  const when_to_seek_care = "when_to_seek_care" in item && Array.isArray(item.when_to_seek_care)
    ? item.when_to_seek_care
    : [];
  const prevention_tips = "prevention_tips" in item && Array.isArray(item.prevention_tips)
    ? item.prevention_tips
    : [];
  const emergency_indicators = "emergency_indicators" in item && Array.isArray(item.emergency_indicators)
    ? item.emergency_indicators
    : [];
  const icd_codes = arrayify(item.icd_codes ?? []);
  const differential_diagnoses = Array.isArray(item.differential_diagnoses) ? item.differential_diagnoses : [];
  const risk_factors = arrayify(item.risk_factors ?? []);
  const enhanced_analysis = !!item.enhanced_analysis;

  return {
    id: item.id,
    user_id: item.user_id,
    category: item.category,
    symptoms: processedSymptoms,
    assessment_date: item.assessment_date || new Date().toISOString(),
    condition_name: item.condition_name,
    percentage_match: item.percentage_match,
    result: item.result,
    recommendation: item.recommendation || '',
    ai_recommendation: item.ai_recommendation || '',
    ai_model: item.ai_model || 'standard_ai',
    enhanced_analysis,
    confidence_score: item.confidence_score,
    severity_score: item.severity_score,
    urgency_level: item.urgency_level,
    self_care_guidance,
    when_to_seek_care,
    prevention_tips,
    emergency_indicators,
    followup_recommendations,
    icd_codes,
    differential_diagnoses,
    risk_factors,
  };
}

export function formatForResults(assessment: any): PyTorchMedalpacaAnalysisResult {
  return {
    condition_name: assessment.condition_name || 'Previous Assessment',
    confidence_score: assessment.confidence_score || assessment.percentage_match || 50,
    icd_codes: assessment.icd_codes || [],
    differential_diagnoses: assessment.differential_diagnoses || [],
    severity_score: assessment.severity_score || (assessment.result?.toLowerCase() === 'severe' ? 8 : assessment.result?.toLowerCase() === 'moderate' ? 5 : 3),
    urgency_level: assessment.urgency_level || (assessment.result?.toLowerCase() === 'severe' ? 'high' : assessment.result?.toLowerCase() === 'moderate' ? 'medium' : 'low'),
    risk_factors: assessment.risk_factors || [],
    followup_recommendations: assessment.followup_recommendations ||
      (assessment.recommendation ? [assessment.recommendation] :
        ['Consult with healthcare provider for follow-up']),
    emergency_indicators: assessment.emergency_indicators || (
      assessment.result?.toLowerCase() === 'severe' ? ['Severe symptoms detected in previous assessment'] : []),
    self_care_guidance: assessment.self_care_guidance || [],
    when_to_seek_care: assessment.when_to_seek_care || [],
    prevention_tips: assessment.prevention_tips || [],
    pytorch_enhanced: assessment.enhanced_analysis || false,
    neural_correlates: assessment.neural_correlates || {
      pattern_confidence: (assessment.confidence_score || 50) / 100,
      feature_importance: ['previous_assessment_data'],
      neural_network_version: 'historical_data_v1.0'
    },
    medalpaca_reasoning: assessment.ai_recommendation || assessment.recommendation || 'Previous assessment data review',
    medical_guidance_confidence: assessment.confidence_score || assessment.percentage_match || 75,
    self_identification_support: {
      symptom_matching_accuracy: assessment.confidence_score || assessment.percentage_match || 75,
      condition_likelihood_breakdown: assessment.differential_diagnoses?.map((d: any) => 
        `${d.condition}: ${d.probability}% likelihood`
      ) || [],
      patient_education_points: assessment.self_care_guidance || []
    }
  };
}
