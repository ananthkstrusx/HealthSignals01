-- Population Health Cancer Risk Stratification Module Tables

-- Patient intake and authentication table
CREATE TABLE IF NOT EXISTS public.population_health_patient_intake (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  organization_id UUID,
  volunteer_id UUID,
  national_identifier TEXT, -- Aadhaar/ABHA for India, configurable for other countries
  national_identifier_type TEXT DEFAULT 'aadhaar', -- aadhaar, abha, ssn, nhs, etc.
  name TEXT NOT NULL,
  age INTEGER NOT NULL,
  gender TEXT NOT NULL,
  ethnicity TEXT,
  language_preference TEXT DEFAULT 'en',
  consent_given BOOLEAN NOT NULL DEFAULT false,
  consent_timestamp TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Vitals and biomarkers capture table
CREATE TABLE IF NOT EXISTS public.population_health_vitals_biomarkers (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_intake_id UUID REFERENCES public.population_health_patient_intake(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Vitals
  bp_systolic INTEGER,
  bp_diastolic INTEGER,
  heart_rate INTEGER,
  spo2 NUMERIC(5,2),
  temperature NUMERIC(4,2),
  breath_rate NUMERIC(4,1),
  
  -- Lab markers
  hb NUMERIC(4,2), -- Hemoglobin
  hba1c NUMERIC(4,2), -- HbA1C
  cholesterol_total NUMERIC(6,2),
  bilirubin NUMERIC(4,2),
  cbc_wbc NUMERIC(6,2), -- White Blood Cell count
  cbc_rbc NUMERIC(4,2), -- Red Blood Cell count
  
  -- Symptom logs
  symptoms_structured JSONB DEFAULT '{}',
  symptoms_free_text TEXT,
  voice_input_url TEXT, -- URL to stored voice recording
  voice_transcription TEXT, -- Whisper transcription
  
  -- Additional metrics
  sleep_quality NUMERIC(5,2),
  lifestyle_logs JSONB DEFAULT '{}',
  behavioral_journal TEXT,
  
  -- rPPG signals
  rppg_signal JSONB DEFAULT '{}',
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Edge AI triage results table
CREATE TABLE IF NOT EXISTS public.population_health_edge_triage (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  vitals_biomarkers_id UUID REFERENCES public.population_health_vitals_biomarkers(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Triage results
  urgency_score TEXT NOT NULL, -- Low, Moderate, High
  urgency_numeric NUMERIC(3,2), -- 0-1 score
  organ_specific_risks JSONB DEFAULT '{}',
  preliminary_flags JSONB DEFAULT '{}',
  
  -- Model info
  model_version TEXT DEFAULT 'llama-3-8b-edge',
  processing_timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  offline_processed BOOLEAN DEFAULT true,
  synced_to_cloud BOOLEAN DEFAULT false,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Cloud/On-prem AI analysis results table
CREATE TABLE IF NOT EXISTS public.population_health_cloud_analysis (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  edge_triage_id UUID REFERENCES public.population_health_edge_triage(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- AI Analysis results
  llama_70b_reasoning JSONB DEFAULT '{}',
  biomedlm_inference JSONB DEFAULT '{}',
  pubmedbert_verification JSONB DEFAULT '{}',
  
  -- Cancer risk assessment
  cancer_risk_scores JSONB DEFAULT '{}', -- Per cancer type
  differential_diagnosis JSONB DEFAULT '{}',
  confidence_score NUMERIC(5,4),
  
  -- Bias testing results
  bias_metrics JSONB DEFAULT '{}',
  fairness_score NUMERIC(5,4),
  
  model_versions JSONB DEFAULT '{}',
  processing_metadata JSONB DEFAULT '{}',
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- CareLink orchestration table
CREATE TABLE IF NOT EXISTS public.population_health_carelink (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  cloud_analysis_id UUID REFERENCES public.population_health_cloud_analysis(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  
  -- Orchestration results
  tailored_nudges JSONB DEFAULT '{}',
  language_adaptations JSONB DEFAULT '{}',
  cultural_calibrations JSONB DEFAULT '{}',
  
  -- Referral assignments
  referral_type TEXT, -- GP, specialist, psych-oncology, community_health_worker
  referral_details JSONB DEFAULT '{}',
  referral_priority TEXT, -- urgent, routine, follow_up
  
  -- Notifications
  push_notifications_sent JSONB DEFAULT '{}',
  referral_slip_generated BOOLEAN DEFAULT false,
  referral_slip_url TEXT,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Event mode tracking table
CREATE TABLE IF NOT EXISTS public.population_health_events (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  organization_id UUID,
  
  -- Event details
  event_name TEXT NOT NULL,
  event_location TEXT NOT NULL,
  event_date DATE NOT NULL,
  event_mode_active BOOLEAN DEFAULT false,
  
  -- Event configuration
  kiosk_count INTEGER DEFAULT 10,
  edge_models_deployed JSONB DEFAULT '{}', -- LLaMA-3-8B, Whisper Medium
  
  -- Queue management
  current_queue_length INTEGER DEFAULT 0,
  max_queue_capacity INTEGER DEFAULT 100,
  estimated_wait_time INTEGER DEFAULT 0, -- minutes
  
  -- Volunteer tracking
  volunteers_checked_in JSONB DEFAULT '{}',
  volunteer_assignments JSONB DEFAULT '{}',
  
  -- Media and permissions
  police_permission_obtained BOOLEAN DEFAULT false,
  crowd_safety_measures JSONB DEFAULT '{}',
  media_coverage_notes TEXT,
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Synthetic dataset table for training
CREATE TABLE IF NOT EXISTS public.population_health_synthetic_dataset (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  
  -- Subject information
  subject_id TEXT NOT NULL,
  cancer_type TEXT NOT NULL, -- GI_CRC, GI_Stomach, GI_Liver, Lung, Breast, Ovarian_Uterine, Thyroid, CNS, Hematologic_AML, Hematologic_Lymphoma, Cervical, Prostate
  age INTEGER NOT NULL, -- 18-90
  gender TEXT NOT NULL, -- Male, Female, Non-binary
  ethnicity TEXT NOT NULL, -- Indian, East_Asian, Caucasian, African, Middle_Eastern, Latin_American, American
  region TEXT,
  language_pref TEXT,
  faith_cultural_context TEXT,
  
  -- Vitals
  bp_systolic INTEGER, -- 90-180
  bp_diastolic INTEGER, -- 60-120
  heart_rate INTEGER, -- 50-120
  spo2 NUMERIC(5,2), -- 85-100
  temperature NUMERIC(4,2), -- 36-39
  
  -- Lab markers
  hb NUMERIC(4,2), -- 8-18
  hba1c NUMERIC(4,2), -- 4-14
  cholesterol_total NUMERIC(6,2), -- 100-300
  bilirubin NUMERIC(4,2), -- 0.1-2.0
  cbc_wbc NUMERIC(6,2), -- 3-15
  cbc_rbc NUMERIC(4,2), -- 3-6
  
  -- Symptoms and signals
  symptoms_structured JSONB DEFAULT '{}',
  symptoms_free_text TEXT,
  rppg_signal JSONB DEFAULT '{}', -- Array of 300-500 points
  breath_rate NUMERIC(4,1), -- 10-30
  sleep_quality NUMERIC(5,2), -- 0-100
  lifestyle_logs JSONB DEFAULT '{}',
  behavioral_journal TEXT,
  
  -- Risk scoring
  ai_risk_score NUMERIC(5,4), -- 0-1
  
  -- Metadata
  timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  provenance JSONB DEFAULT '{}', -- Generation metadata, version, source
  dataset_version TEXT DEFAULT '1.0',
  
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.population_health_patient_intake ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.population_health_vitals_biomarkers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.population_health_edge_triage ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.population_health_cloud_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.population_health_carelink ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.population_health_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.population_health_synthetic_dataset ENABLE ROW LEVEL SECURITY;

-- RLS Policies for patient intake
CREATE POLICY "Users can manage their patient intake" ON public.population_health_patient_intake
  FOR ALL USING (auth.uid() = user_id OR public.is_admin_or_super_user());

-- RLS Policies for vitals biomarkers
CREATE POLICY "Users can manage their vitals biomarkers" ON public.population_health_vitals_biomarkers
  FOR ALL USING (auth.uid() = user_id OR public.is_admin_or_super_user());

-- RLS Policies for edge triage
CREATE POLICY "Users can manage their edge triage" ON public.population_health_edge_triage
  FOR ALL USING (auth.uid() = user_id OR public.is_admin_or_super_user());

-- RLS Policies for cloud analysis
CREATE POLICY "Users can manage their cloud analysis" ON public.population_health_cloud_analysis
  FOR ALL USING (auth.uid() = user_id OR public.is_admin_or_super_user());

-- RLS Policies for carelink
CREATE POLICY "Users can manage their carelink" ON public.population_health_carelink
  FOR ALL USING (auth.uid() = user_id OR public.is_admin_or_super_user());

-- RLS Policies for events (organization level)
CREATE POLICY "Organization members can manage events" ON public.population_health_events
  FOR ALL USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND (organization_id = population_health_events.organization_id OR role IN ('super_user', 'org_admin'))
    )
  );

-- RLS Policies for synthetic dataset (restricted access)
CREATE POLICY "Restricted access to synthetic dataset" ON public.population_health_synthetic_dataset
  FOR ALL USING (
    (auth.jwt() ->> 'email') = ANY (ARRAY['asubramanian@trustr.ai', 'asubramanian@forecura.ai'])
    OR public.is_admin_or_super_user()
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_patient_intake_user_id ON public.population_health_patient_intake(user_id);
CREATE INDEX IF NOT EXISTS idx_patient_intake_organization ON public.population_health_patient_intake(organization_id);
CREATE INDEX IF NOT EXISTS idx_vitals_biomarkers_patient ON public.population_health_vitals_biomarkers(patient_intake_id);
CREATE INDEX IF NOT EXISTS idx_edge_triage_vitals ON public.population_health_edge_triage(vitals_biomarkers_id);
CREATE INDEX IF NOT EXISTS idx_cloud_analysis_triage ON public.population_health_cloud_analysis(edge_triage_id);
CREATE INDEX IF NOT EXISTS idx_carelink_analysis ON public.population_health_carelink(cloud_analysis_id);
CREATE INDEX IF NOT EXISTS idx_events_organization ON public.population_health_events(organization_id);
CREATE INDEX IF NOT EXISTS idx_synthetic_cancer_type ON public.population_health_synthetic_dataset(cancer_type);
CREATE INDEX IF NOT EXISTS idx_synthetic_ethnicity ON public.population_health_synthetic_dataset(ethnicity);

-- Create updated_at triggers
CREATE TRIGGER update_patient_intake_updated_at BEFORE UPDATE ON public.population_health_patient_intake
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_vitals_biomarkers_updated_at BEFORE UPDATE ON public.population_health_vitals_biomarkers
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_edge_triage_updated_at BEFORE UPDATE ON public.population_health_edge_triage
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_cloud_analysis_updated_at BEFORE UPDATE ON public.population_health_cloud_analysis
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_carelink_updated_at BEFORE UPDATE ON public.population_health_carelink
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_events_updated_at BEFORE UPDATE ON public.population_health_events
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_synthetic_dataset_updated_at BEFORE UPDATE ON public.population_health_synthetic_dataset
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();