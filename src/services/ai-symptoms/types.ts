
export interface SymptomAnalysisRequest {
  symptoms: string[];
  additionalInfo?: {
    age?: number;
    gender?: string;
    duration?: string;
    severity?: string;
    bodyPart?: string;
    medicalHistory?: string[];
  };
}

export interface AISymptomAnalysis {
  condition_name: string;
  confidence_score: number;
  icd_codes: string[];
  differential_diagnoses: {
    condition: string;
    probability: number;
    icd_code?: string;
  }[];
  severity_score: number;
  urgency_level: 'low' | 'medium' | 'high' | 'emergency';
  risk_factors: string[];
  followup_recommendations: string[];
  emergency_indicators: string[];
  
  // Enhanced Medalpaca fields
  self_care_guidance?: string[];
  when_to_seek_care?: string[];
  prevention_tips?: string[];
}

export interface SymptomTrend {
  id: string;
  symptom_name: string;
  frequency_score: number;
  severity_trend: 'improving' | 'worsening' | 'stable';
  total_occurrences: number;
  average_severity: number;
  first_occurrence: string;
  last_occurrence: string;
}

// Enhanced PyTorch Medalpaca analysis result interface
export interface PyTorchMedalpacaAnalysisResult extends AISymptomAnalysis {
  pytorch_enhanced: boolean;
  neural_correlates: {
    pattern_confidence: number;
    feature_importance: string[];
    neural_network_version: string;
  };
  medalpaca_reasoning: string;
  medical_guidance_confidence: number;
  self_identification_support: {
    symptom_matching_accuracy: number;
    condition_likelihood_breakdown: string[];
    patient_education_points: string[];
  };
  // Add proprietary features type
  proprietary_features?: {
    scientific_wellbeing_enabled: boolean;
    temporal_memory_enabled: boolean;
    multimodal_validation_enabled: boolean;
    agentic_resolver_enabled: boolean;
    sdoh_integration_enabled: boolean;
    causal_reasoning_enabled: boolean;
    nudging_system_enabled: boolean;
  };
  // Additional proprietary fields
  scientific_wellbeing_score?: number;
  temporal_patterns?: any;
  multimodal_validation?: any;
  agentic_questions?: any;
  causal_reasoning?: any;
  sdoh_factors?: any;
  social_risk_adjustment?: number;
}
