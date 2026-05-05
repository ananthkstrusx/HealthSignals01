
export interface DiseaseTypeSettings {
  enabled: boolean;
  apiKey: string | null;
  apiUrl: string | null;
  oauthPassword: string | null;
  lastSync?: string;
}

export interface DiseaseProgressionSettings {
  id?: string;
  user_id?: string;
  cvd: DiseaseTypeSettings;
  liver: DiseaseTypeSettings;
  ckd: DiseaseTypeSettings;
  prediabetes: DiseaseTypeSettings;
  copd: DiseaseTypeSettings;
  created_at?: string;
  updated_at?: string;
}

export type DiseaseType = 'cvd' | 'liver' | 'ckd' | 'prediabetes' | 'copd';

export interface FieldAvailability {
  id: string;
  name: string;
  available: boolean;
  lastDate?: string;
}

export interface TimeframeFilter {
  startDate: Date;
  endDate: Date;
}

export interface RiskScoreResult {
  score: number;
  riskLevel: 'low' | 'moderate' | 'high' | 'very_high';
  confidence: number;
  recommendations: string[];
  biomarkers: Array<{
    name: string;
    value: number | string;
    unit: string;
    normalRange: string;
    impact: 'positive' | 'negative' | 'neutral';
  }>;
}

export interface DiseaseIndicator {
  name: string;
  value: number | string;
  unit: string;
  normalRange?: string;
  status: 'normal' | 'elevated' | 'high' | 'low' | 'critical' | 'unknown';
}

export interface ProgressionData {
  current: RiskScoreResult;
  historical: Array<{
    date: string;
    score: number;
  }>;
  indicators: DiseaseIndicator[];
  lastUpdated?: string;
}
