-- ECG Data Source Hierarchy Tables (Super User Only Access)

-- Create enum for data tiers
CREATE TYPE ecg_data_tier AS ENUM (
  'tier_1_real_clinical',
  'tier_2_synthetic_primary',
  'tier_3_real_unpaired',
  'tier_4_synthetic_edge_cases'
);

-- Create enum for provenance tracking
CREATE TYPE data_provenance AS ENUM ('real', 'synthetic');

-- Create enum for intended use
CREATE TYPE data_intended_use AS ENUM (
  'validation',
  'test',
  'training',
  'fine_tune',
  'pre_training'
);

-- ECG Data Sources table
CREATE TABLE public.ecg_data_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  tier ecg_data_tier NOT NULL,
  provenance data_provenance NOT NULL,
  source_name TEXT NOT NULL,
  source_description TEXT,
  target_usage_percentage NUMERIC(5,2) CHECK (target_usage_percentage >= 0 AND target_usage_percentage <= 100),
  validation_role data_intended_use NOT NULL,
  total_samples INTEGER DEFAULT 0,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Synthetic ECG Generation Configurations
CREATE TABLE public.synthetic_ecg_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  generator_name TEXT NOT NULL DEFAULT 'ForecuraSynth_v3',
  generator_version TEXT NOT NULL,
  physics_informed BOOLEAN DEFAULT TRUE,
  sampling_rate INTEGER DEFAULT 500,
  duration_seconds INTEGER DEFAULT 10,
  lead_count INTEGER DEFAULT 12,
  
  -- Conditional inputs
  heart_rate_range INTEGER[] DEFAULT '{40, 180}',
  rhythm_types TEXT[] DEFAULT ARRAY['normal_sinus', 'afib', 'aflutter', 'svt', 'vt', 'bradycardia', 'tachycardia'],
  pathology_vectors JSONB DEFAULT '{}'::jsonb,
  noise_parameters JSONB DEFAULT '{}'::jsonb,
  
  -- Quality assurance
  kl_divergence_threshold NUMERIC(5,3) DEFAULT 0.050,
  last_qa_result JSONB DEFAULT '{}'::jsonb,
  qa_passed BOOLEAN DEFAULT FALSE,
  
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Synthetic ECG Generated Samples
CREATE TABLE public.synthetic_ecg_samples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  config_id UUID REFERENCES public.synthetic_ecg_configs(id),
  data_source_id UUID REFERENCES public.ecg_data_sources(id),
  
  -- ECG Data (12-lead waveforms)
  lead_i NUMERIC[] NOT NULL,
  lead_ii NUMERIC[] NOT NULL,
  lead_iii NUMERIC[] NOT NULL,
  lead_avr NUMERIC[] NOT NULL,
  lead_avl NUMERIC[] NOT NULL,
  lead_avf NUMERIC[] NOT NULL,
  lead_v1 NUMERIC[] NOT NULL,
  lead_v2 NUMERIC[] NOT NULL,
  lead_v3 NUMERIC[] NOT NULL,
  lead_v4 NUMERIC[] NOT NULL,
  lead_v5 NUMERIC[] NOT NULL,
  lead_v6 NUMERIC[] NOT NULL,
  
  -- Labels and metadata
  provenance data_provenance NOT NULL DEFAULT 'synthetic',
  generator_seed BIGINT NOT NULL,
  pathology_label TEXT,
  rhythm_label TEXT NOT NULL,
  heart_rate INTEGER,
  
  -- Paired biomarkers (if applicable)
  hemoglobin NUMERIC,
  hba1c NUMERIC,
  total_cholesterol INTEGER,
  bilirubin NUMERIC,
  biomarker_correlations JSONB DEFAULT '{}'::jsonb,
  
  -- Quality metrics
  morphology_features JSONB DEFAULT '{}'::jsonb,
  intended_use data_intended_use NOT NULL,
  
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Training Strategy Configurations
CREATE TABLE public.ecg_training_strategies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  strategy_name TEXT NOT NULL,
  
  -- Stage 1: Self-supervised pre-training
  stage1_enabled BOOLEAN DEFAULT TRUE,
  stage1_synthetic_percentage NUMERIC(5,2) DEFAULT 50.0,
  stage1_unlabeled_percentage NUMERIC(5,2) DEFAULT 50.0,
  stage1_loss_function TEXT DEFAULT 'SimCLR',
  
  -- Stage 2: Supervised blended training
  stage2_enabled BOOLEAN DEFAULT TRUE,
  stage2_real_weight NUMERIC(3,2) DEFAULT 0.70,
  stage2_synthetic_weight NUMERIC(3,2) DEFAULT 0.30,
  stage2_curriculum_enabled BOOLEAN DEFAULT TRUE,
  
  -- Stage 3: Fine-tuning
  stage3_enabled BOOLEAN DEFAULT TRUE,
  stage3_freeze_backbone BOOLEAN DEFAULT TRUE,
  stage3_synthetic_edge_weight NUMERIC(3,2) DEFAULT 0.50,
  stage3_validation_plateau_threshold NUMERIC(5,3) DEFAULT 0.005,
  
  current_stage INTEGER DEFAULT 1,
  training_progress JSONB DEFAULT '{}'::jsonb,
  
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Domain Gap Audit Results
CREATE TABLE public.ecg_domain_gap_audits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  audit_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Metrics
  fid_score NUMERIC(8,4),
  mmd_score NUMERIC(8,4),
  kl_divergence NUMERIC(8,4),
  
  -- Feature distribution comparisons
  qrs_duration_kl NUMERIC(8,4),
  qtc_kl NUMERIC(8,4),
  st_deviation_kl NUMERIC(8,4),
  lead_covariance_similarity NUMERIC(5,2),
  psd_shape_correlation NUMERIC(5,2),
  
  -- Thresholds and pass/fail
  fid_threshold NUMERIC(5,2) DEFAULT 0.10,
  mmd_threshold NUMERIC(5,2) DEFAULT 0.10,
  audit_passed BOOLEAN DEFAULT FALSE,
  
  audit_details JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Validation Metrics (Real Data Only)
CREATE TABLE public.ecg_validation_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  validation_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  
  -- Model performance (real data only)
  accuracy NUMERIC(5,2),
  precision_score NUMERIC(5,2),
  recall NUMERIC(5,2),
  f1_score NUMERIC(5,2),
  auc_roc NUMERIC(5,2),
  
  -- Bias control
  delta_auc_real NUMERIC(5,2),
  metric_drift_acceptable BOOLEAN DEFAULT TRUE,
  
  -- Explainability parity
  feature_importance_real JSONB DEFAULT '{}'::jsonb,
  feature_importance_synthetic JSONB DEFAULT '{}'::jsonb,
  explainability_parity_score NUMERIC(5,2),
  
  -- Validation dataset info
  validation_sample_count INTEGER NOT NULL,
  real_data_percentage NUMERIC(5,2) DEFAULT 100.0,
  
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Data Provenance Tracking
CREATE TABLE public.ecg_data_provenance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id),
  
  dataset_name TEXT NOT NULL,
  percentage_of_total NUMERIC(5,2),
  provenance data_provenance NOT NULL,
  intended_use data_intended_use NOT NULL,
  validation_used BOOLEAN DEFAULT FALSE,
  source_id TEXT,
  
  -- Regulatory documentation
  regulatory_notes TEXT,
  performance_metrics_source BOOLEAN DEFAULT FALSE,
  
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Enable RLS on all tables
ALTER TABLE public.ecg_data_sources ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.synthetic_ecg_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.synthetic_ecg_samples ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecg_training_strategies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecg_domain_gap_audits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecg_validation_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecg_data_provenance ENABLE ROW LEVEL SECURITY;

-- Super User Only Policies
CREATE POLICY "Super users can manage data sources"
  ON public.ecg_data_sources
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'super_user'
    )
  );

CREATE POLICY "Super users can manage synthetic configs"
  ON public.synthetic_ecg_configs
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'super_user'
    )
  );

CREATE POLICY "Super users can manage synthetic samples"
  ON public.synthetic_ecg_samples
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'super_user'
    )
  );

CREATE POLICY "Super users can manage training strategies"
  ON public.ecg_training_strategies
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'super_user'
    )
  );

CREATE POLICY "Super users can manage domain gap audits"
  ON public.ecg_domain_gap_audits
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'super_user'
    )
  );

CREATE POLICY "Super users can manage validation metrics"
  ON public.ecg_validation_metrics
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'super_user'
    )
  );

CREATE POLICY "Super users can manage data provenance"
  ON public.ecg_data_provenance
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles
      WHERE id = auth.uid() AND role = 'super_user'
    )
  );

-- Create indexes for performance
CREATE INDEX idx_ecg_data_sources_tier ON public.ecg_data_sources(tier);
CREATE INDEX idx_ecg_data_sources_user ON public.ecg_data_sources(user_id);
CREATE INDEX idx_synthetic_samples_config ON public.synthetic_ecg_samples(config_id);
CREATE INDEX idx_synthetic_samples_intended_use ON public.synthetic_ecg_samples(intended_use);
CREATE INDEX idx_validation_metrics_date ON public.ecg_validation_metrics(validation_date DESC);
CREATE INDEX idx_domain_gap_audits_date ON public.ecg_domain_gap_audits(audit_date DESC);

-- Update timestamp triggers
CREATE TRIGGER update_ecg_data_sources_updated_at
  BEFORE UPDATE ON public.ecg_data_sources
  FOR EACH ROW
  EXECUTE FUNCTION public.update_pytorch_tables_updated_at();

CREATE TRIGGER update_synthetic_ecg_configs_updated_at
  BEFORE UPDATE ON public.synthetic_ecg_configs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_pytorch_tables_updated_at();

CREATE TRIGGER update_ecg_training_strategies_updated_at
  BEFORE UPDATE ON public.ecg_training_strategies
  FOR EACH ROW
  EXECUTE FUNCTION public.update_pytorch_tables_updated_at();

CREATE TRIGGER update_ecg_data_provenance_updated_at
  BEFORE UPDATE ON public.ecg_data_provenance
  FOR EACH ROW
  EXECUTE FUNCTION public.update_pytorch_tables_updated_at();