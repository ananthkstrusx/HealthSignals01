
export interface TimeContextMetadata {
  timestamp: string;
  timezone: string;
  time_context: string;
  fasting_status: string;
  time_phase: string;
  hours_since_meal?: number;
  circadian_phase?: string;
  expected_variance?: number;
}

export interface BiomarkerReading {
  id: string;
  user_id: string;
  scan_date: string;
  scan_type?: string;
  scan_duration?: number;
  biomarkers: {
    heart_rate?: number;
    respiration_rate?: number;
    spO2?: number;
    systolic_bp?: number;
    diastolic_bp?: number;
    hrv?: number;
    stress_level?: number;
    hemoglobin?: number;
    hbA1c?: number;
    total_cholesterol?: number;
    blood_glucose?: number;
    temperature?: number;
    bilirubin?: number;
    hydration?: number;
    fatigue?: number;
  };
  research_biomarkers?: {
    ldl_cholesterol?: number;
    hdl_cholesterol?: number;
    triglycerides?: number;
    creatinine?: number;
    bun?: number;
    albumin?: number;
    fatigue?: number;
    stress_level?: number;
    hydration?: number;
    [key: string]: any;
  };
  vitals: {
    heart_rate?: number;
    systolic_bp?: number;
    diastolic_bp?: number;
    temperature?: number;
    oxygen_saturation?: number;
    respiration_rate?: number;
    hrv?: number;
    hydration_percentage?: number;
  };
  risk_scores: {
    cardiovascular?: number;
    diabetes?: number;
    overall?: number;
    cardiac_risk?: number;
    metabolic_risk?: number;
  };
  confidence_score?: number;
  notes?: string;
  od_values?: {
    odRed?: number | number[];
    odGreen?: number | number[];
    odBlue?: number | number[];
    odYellow?: number | number[];
  };
  ecg_data?: {
    heart_rate?: number;
    rhythm_classification?: string;
    pr_interval?: number;
    qrs_duration?: number;
    qt_interval?: number;
    anomalies?: any[];
    signal_quality?: number;
  };
  time_context_metadata?: TimeContextMetadata;
}

export interface UseBiomarkerReadingsReturn {
  latestReading: BiomarkerReading | null;
  isLoading: boolean;
  generateSampleData: () => Promise<void>;
  wellnessScore: number;
  vitals: BiomarkerReading['vitals'];
  biomarkers: BiomarkerReading['biomarkers'];
  refetchData: () => void;
  addReading: (readingData: Partial<BiomarkerReading>) => Promise<boolean>;
}
