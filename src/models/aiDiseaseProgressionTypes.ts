
// Disease progression settings types
export interface DiseaseTypeSettings {
  enabled: boolean;
  apiKey: string | null;
  apiUrl: string | null;
  oauthPassword: string | null;
  lastSync?: string;
}

export interface DiseaseProgressionSettings {
  cvd: DiseaseTypeSettings;
  liver: DiseaseTypeSettings;
  prediabetes: DiseaseTypeSettings;
  copd: DiseaseTypeSettings;
  ckd: DiseaseTypeSettings;
  
  // For SQL column fields - don't use these directly in code
  cvd_api_url?: string;
  cvd_oauth_password?: string;
  liver_api_url?: string;
  liver_oauth_password?: string;
  prediabetes_api_url?: string;
  prediabetes_oauth_password?: string;
  copd_api_url?: string;
  copd_oauth_password?: string;
  ckd_api_url?: string;
  ckd_oauth_password?: string;
  
  // Database fields
  id?: string;
  user_id?: string;
  created_at?: string;
  updated_at?: string;
}

// Base risk model type
interface BaseRiskModel {
  id: string;
  user_id: string;
  prediction_date: string;
  risk_score: number;
  confidence_score: number;
  recommendations: string[];
  created_at: string;
  updated_at: string;
}

// CVD risk model
export interface AICVDRiskModel extends BaseRiskModel {
  age: number;
  gender: string;
  height: number;
  weight: number;
  bmi: number;
  heart_rate: number;
  systolic_bp: number;
  diastolic_bp: number;
  smoking: boolean;
  chewing_tobacco: boolean;
  physical_activity: string;
  diet: string;
  alcohol: string;
  psychological_stress: string;
  diabetes_mellitus: boolean;
  hypertension: boolean;
  dyslipidemia: boolean;
  previous_heart_disease: boolean;
  family_history_heart_disease: boolean;
}

// Liver risk model
export interface AILiverRiskModel extends BaseRiskModel {
  age: number;
  gender: string;
  height: number;
  weight: number;
  bmi: number;
  diabetes_mellitus: boolean;
  dyslipidemia: boolean;
  hypertension: boolean;
  fatty_liver_disease: boolean;
  liver_disease_history: boolean;
  alcohol_consumption: string;
  alt: number;
  ast: number;
  alkaline_phosphatase: number;
  total_bilirubin: number;
  albumin: number;
  total_protein: number;
  total_cholesterol: number;
  ldl_cholesterol: number;
  platelet_count: number;
}

// Prediabetes risk model
export interface AIPrediabetesRiskModel extends BaseRiskModel {
  age: number;
  gender: string;
  height: number;
  weight: number;
  bmi: number;
  family_history_diabetes: boolean;
  dyslipidemia: boolean;
  hypertension: boolean;
  alcohol_consumption: string;
  past_medical_history: string[];
  symptoms: string[];
  diet: string;
  physical_activity: string;
  waist_circumference: number;
  weight_change: number;
  hba1c: number;
  fasting_glucose: number;
}

// COPD risk model
export interface AICOPDRiskModel extends BaseRiskModel {
  age: number;
  gender: string;
  smoking_history: boolean;
  smoking_pack_years?: number;
  respiratory_symptoms: string[];
  occupational_exposures?: string;
  family_history_copd?: boolean;
  fev1_fvc_ratio?: number;
}

// CKD risk model
export interface AICKDRiskModel extends BaseRiskModel {
  age: number;
  gender: string;
  hypertension: boolean;
  diabetes: boolean;
  cardiovascular_disease?: boolean;
  egfr?: number;
  albumin_creatinine_ratio?: number;
  proteinuria?: boolean;
  bmi: number;
  smoking: boolean;
}
