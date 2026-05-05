-- ECG-Biomarker Integration Tables with Demographics

-- Table for ECG-predicted biomarkers (rECHOmmend)
CREATE TABLE IF NOT EXISTS public.ecg_biomarker_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  ecg_analysis_id UUID REFERENCES public.ai_ecg_analyses(id) ON DELETE CASCADE,
  
  -- Predicted biomarkers
  predicted_hemoglobin NUMERIC,
  predicted_hba1c NUMERIC,
  predicted_cholesterol NUMERIC,
  predicted_bilirubin NUMERIC,
  predicted_ldl NUMERIC,
  predicted_hdl NUMERIC,
  predicted_triglycerides NUMERIC,
  
  -- Confidence scores
  hemoglobin_confidence NUMERIC,
  hba1c_confidence NUMERIC,
  cholesterol_confidence NUMERIC,
  bilirubin_confidence NUMERIC,
  
  -- ECG features that contributed
  contributing_features JSONB DEFAULT '{}',
  
  -- Model metadata
  model_version TEXT DEFAULT 'rECHOmmend-v1.0',
  prediction_method TEXT DEFAULT 'deep_learning',
  
  -- Demographics
  age_group TEXT,
  gender TEXT,
  ethnicity TEXT,
  region TEXT,
  fitzpatrick_scale TEXT,
  is_chronic_patient BOOLEAN DEFAULT false,
  chronic_conditions JSONB DEFAULT '[]',
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table for cross-modal ECG+rPPG integration (MCMED)
CREATE TABLE IF NOT EXISTS public.ecg_rppg_fusion (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  ecg_analysis_id UUID REFERENCES public.ai_ecg_analyses(id),
  biomarker_reading_id UUID REFERENCES public.ai_biomarker_readings(id),
  
  -- Integrated signals
  ecg_signal JSONB NOT NULL DEFAULT '{}',
  rppg_signal JSONB NOT NULL DEFAULT '{}',
  signal_alignment JSONB DEFAULT '{}',
  
  -- Cross-modal predictions
  fused_heart_rate NUMERIC,
  fused_hrv NUMERIC,
  fused_spo2 NUMERIC,
  predicted_stress_index NUMERIC,
  predicted_fatigue_level TEXT,
  
  -- Biomarker predictions from fusion
  fused_biomarker_predictions JSONB DEFAULT '{}',
  
  -- Quality metrics
  signal_quality_score NUMERIC,
  motion_artifacts_detected BOOLEAN DEFAULT false,
  alignment_confidence NUMERIC,
  
  -- Anomaly detection
  anomalies_detected JSONB DEFAULT '[]',
  early_warning_indicators JSONB DEFAULT '{}',
  
  -- Demographics
  age_group TEXT,
  gender TEXT,
  ethnicity TEXT,
  region TEXT,
  fitzpatrick_scale TEXT,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table for synthetic ECG data (GenECG)
CREATE TABLE IF NOT EXISTS public.synthetic_ecg_dataset (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Synthetic ECG waveform
  ecg_waveform JSONB NOT NULL DEFAULT '{}',
  lead_count INTEGER DEFAULT 12,
  sampling_rate INTEGER DEFAULT 500,
  duration_seconds INTEGER DEFAULT 10,
  
  -- Associated biomarkers
  target_hemoglobin NUMERIC,
  target_hba1c NUMERIC,
  target_cholesterol NUMERIC,
  target_bilirubin NUMERIC,
  
  -- Demographics for synthetic data
  synthetic_age INTEGER,
  synthetic_gender TEXT,
  synthetic_ethnicity TEXT,
  synthetic_region TEXT,
  synthetic_fitzpatrick TEXT,
  
  -- Clinical scenarios
  scenario_type TEXT, -- 'normal', 'anemia', 'diabetes', 'hypercholesterolemia', 'jaundice'
  arrhythmia_type TEXT,
  progression_stage INTEGER DEFAULT 1,
  
  -- Data augmentation metadata
  generation_method TEXT DEFAULT 'GenECG',
  noise_level NUMERIC DEFAULT 0.05,
  artifact_types JSONB DEFAULT '[]',
  
  -- Quality and validation
  synthetic_quality_score NUMERIC,
  validation_status TEXT DEFAULT 'pending',
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table for longitudinal biomarker trends from ECG
CREATE TABLE IF NOT EXISTS public.ecg_biomarker_trends (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  
  -- Time series data
  trend_start_date TIMESTAMPTZ NOT NULL,
  trend_end_date TIMESTAMPTZ NOT NULL,
  data_points JSONB NOT NULL DEFAULT '[]',
  
  -- Biomarker trends
  hemoglobin_trend JSONB DEFAULT '{}',
  hba1c_trend JSONB DEFAULT '{}',
  cholesterol_trend JSONB DEFAULT '{}',
  
  -- Trend analysis
  trend_direction TEXT, -- 'improving', 'worsening', 'stable'
  velocity_of_change NUMERIC,
  flagged_for_review BOOLEAN DEFAULT false,
  
  -- Demographics
  age_group TEXT,
  gender TEXT,
  ethnicity TEXT,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Table for demographic stratification analytics
CREATE TABLE IF NOT EXISTS public.ecg_biomarker_demographics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Demographic segments
  age_group TEXT NOT NULL,
  gender TEXT NOT NULL,
  ethnicity TEXT NOT NULL,
  region TEXT NOT NULL,
  fitzpatrick_scale TEXT,
  
  -- Aggregated statistics
  total_predictions INTEGER DEFAULT 0,
  avg_hemoglobin NUMERIC,
  avg_hba1c NUMERIC,
  avg_cholesterol NUMERIC,
  avg_prediction_confidence NUMERIC,
  
  -- Model performance by demographic
  demographic_accuracy NUMERIC,
  demographic_bias_score NUMERIC,
  fairness_metrics JSONB DEFAULT '{}',
  
  -- Chronic patient statistics
  chronic_patient_count INTEGER DEFAULT 0,
  chronic_conditions_distribution JSONB DEFAULT '{}',
  
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- RLS policies for ECG-biomarker predictions
ALTER TABLE public.ecg_biomarker_predictions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own ECG biomarker predictions"
  ON public.ecg_biomarker_predictions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own ECG biomarker predictions"
  ON public.ecg_biomarker_predictions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Admins can view all ECG biomarker predictions"
  ON public.ecg_biomarker_predictions FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
    )
  );

-- RLS policies for ECG+rPPG fusion
ALTER TABLE public.ecg_rppg_fusion ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own fusion data"
  ON public.ecg_rppg_fusion FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own fusion data"
  ON public.ecg_rppg_fusion FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- RLS policies for synthetic ECG dataset (restricted to specific emails)
ALTER TABLE public.synthetic_ecg_dataset ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Specific emails can manage synthetic ECG data"
  ON public.synthetic_ecg_dataset FOR ALL
  USING (
    (auth.jwt() ->> 'email') IN ('asubramanian@forecura.ai', 'asubramanian@trustr.ai')
  );

-- RLS policies for demographic analytics (restricted access)
ALTER TABLE public.ecg_biomarker_demographics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Specific emails can view demographic analytics"
  ON public.ecg_biomarker_demographics FOR SELECT
  USING (
    (auth.jwt() ->> 'email') IN ('asubramanian@forecura.ai', 'asubramanian@trustr.ai')
  );

-- Indexes for performance
CREATE INDEX idx_ecg_biomarker_predictions_user ON public.ecg_biomarker_predictions(user_id);
CREATE INDEX idx_ecg_biomarker_predictions_demographics ON public.ecg_biomarker_predictions(age_group, gender, ethnicity, region);
CREATE INDEX idx_ecg_rppg_fusion_user ON public.ecg_rppg_fusion(user_id);
CREATE INDEX idx_synthetic_ecg_demographics ON public.synthetic_ecg_dataset(synthetic_age, synthetic_gender, synthetic_ethnicity);
CREATE INDEX idx_ecg_biomarker_trends_user ON public.ecg_biomarker_trends(user_id);

-- Triggers for updated_at
CREATE OR REPLACE FUNCTION update_ecg_biomarker_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_ecg_biomarker_predictions_updated_at
  BEFORE UPDATE ON public.ecg_biomarker_predictions
  FOR EACH ROW EXECUTE FUNCTION update_ecg_biomarker_updated_at();

CREATE TRIGGER update_ecg_rppg_fusion_updated_at
  BEFORE UPDATE ON public.ecg_rppg_fusion
  FOR EACH ROW EXECUTE FUNCTION update_ecg_biomarker_updated_at();