-- Create comprehensive AI Genomics tables for Forecura platform

-- Core genomics data table
CREATE TABLE public.ai_genomics_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  patient_guid TEXT NOT NULL,
  demographics JSONB NOT NULL DEFAULT '{}',
  genomics JSONB NOT NULL DEFAULT '{}',
  biomarkers JSONB NOT NULL DEFAULT '{}',
  ehr_data JSONB NOT NULL DEFAULT '{}',
  labels JSONB NOT NULL DEFAULT '{}',
  data_quality_score NUMERIC DEFAULT 0.95,
  consent_flags JSONB NOT NULL DEFAULT '{}',
  research_use BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Multi-disease risk predictions
CREATE TABLE public.ai_genomics_risk_predictions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  genomics_data_id UUID REFERENCES ai_genomics_data(id),
  prediction_type TEXT NOT NULL, -- 'cardiac', 'cancer', 'autism', 'diabetes'
  risk_score NUMERIC NOT NULL,
  confidence_score NUMERIC DEFAULT 0.85,
  population_percentile NUMERIC,
  risk_factors JSONB DEFAULT '{}',
  genetic_variants JSONB DEFAULT '{}',
  prs_score NUMERIC,
  proprietary_formula_version TEXT DEFAULT 'v1.0',
  model_version TEXT DEFAULT 'genomics_v1.0',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Proneness predictions (viral, pathogen, environmental)
CREATE TABLE public.ai_genomics_proneness_predictions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  genomics_data_id UUID REFERENCES ai_genomics_data(id),
  proneness_type TEXT NOT NULL, -- 'viral', 'pathogen', 'environmental'
  susceptibility_score NUMERIC NOT NULL,
  severity_risk NUMERIC,
  immune_markers JSONB DEFAULT '{}',
  hla_typing JSONB DEFAULT '{}',
  environmental_factors JSONB DEFAULT '{}',
  population_comparison JSONB DEFAULT '{}',
  forecura_formula_version TEXT DEFAULT 'v1.0',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Variant detection and annotation
CREATE TABLE public.ai_genomics_variants (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  genomics_data_id UUID REFERENCES ai_genomics_data(id),
  chromosome TEXT NOT NULL,
  position BIGINT NOT NULL,
  reference_allele TEXT NOT NULL,
  alternate_allele TEXT NOT NULL,
  variant_type TEXT NOT NULL, -- 'SNP', 'indel', 'CNV', 'structural'
  pathogenicity_score NUMERIC,
  population_frequency NUMERIC,
  clinical_significance TEXT,
  disease_associations JSONB DEFAULT '[]',
  annotation_sources JSONB DEFAULT '{}',
  quality_score NUMERIC DEFAULT 0.9,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Population genomics analysis
CREATE TABLE public.ai_genomics_population_analysis (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  ethnicity TEXT NOT NULL,
  region TEXT NOT NULL,
  age_group TEXT NOT NULL,
  gender TEXT NOT NULL,
  population_size INTEGER DEFAULT 1000,
  allele_frequencies JSONB DEFAULT '{}',
  ancestry_composition JSONB DEFAULT '{}',
  rare_variants JSONB DEFAULT '{}',
  population_specific_risks JSONB DEFAULT '{}',
  comparative_metrics JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- LLM Fine-tuning sessions for genomics
CREATE TABLE public.ai_genomics_llm_finetuning_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  session_name TEXT NOT NULL,
  model_type TEXT NOT NULL, -- 'DNABERT', 'HyenaDNA', 'BioBERT', 'LLaMA-2', 'Mistral'
  training_status TEXT NOT NULL DEFAULT 'pending',
  base_model TEXT NOT NULL,
  target_capability TEXT NOT NULL,
  training_config JSONB NOT NULL DEFAULT '{}',
  fairness_config JSONB NOT NULL DEFAULT '{}',
  subgroup_adapters JSONB DEFAULT '{}',
  performance_metrics JSONB DEFAULT '{}',
  fairness_metrics JSONB DEFAULT '{}',
  model_artifacts JSONB DEFAULT '{}',
  current_epoch INTEGER DEFAULT 0,
  total_epochs INTEGER DEFAULT 10,
  training_loss NUMERIC,
  validation_loss NUMERIC,
  learning_rate NUMERIC DEFAULT 0.0001,
  batch_size INTEGER DEFAULT 32,
  lora_config JSONB DEFAULT '{}',
  ethical_compliance_score NUMERIC,
  started_at TIMESTAMP WITH TIME ZONE,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- LLM Training data for genomics
CREATE TABLE public.ai_genomics_llm_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID REFERENCES ai_genomics_llm_finetuning_sessions(id),
  data_type TEXT NOT NULL, -- 'genomic', 'biomarker', 'clinical', 'multimodal'
  input_data JSONB NOT NULL,
  target_labels JSONB NOT NULL,
  demographic_group TEXT,
  data_quality_score NUMERIC DEFAULT 0.95,
  preprocessing_metadata JSONB DEFAULT '{}',
  tokenization_strategy TEXT,
  sequence_length INTEGER,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Cross-service validation results
CREATE TABLE public.ai_genomics_cross_validation (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  genomics_prediction_id UUID,
  biomarker_reading_id UUID,
  validation_type TEXT NOT NULL, -- 'concordance', 'discordance', 'update'
  concordance_score NUMERIC,
  discrepancy_analysis JSONB DEFAULT '{}',
  model_updates JSONB DEFAULT '{}',
  real_world_outcome JSONB DEFAULT '{}',
  validation_status TEXT DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Real-world data integration
CREATE TABLE public.ai_genomics_rwd_integration (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  genomics_data_id UUID REFERENCES ai_genomics_data(id),
  data_source TEXT NOT NULL, -- 'ehr', 'lab', 'imaging', 'diagnostics'
  integration_type TEXT NOT NULL,
  outcome_data JSONB NOT NULL,
  prediction_validation JSONB DEFAULT '{}',
  model_performance_impact JSONB DEFAULT '{}',
  continuous_learning_updates JSONB DEFAULT '{}',
  integration_status TEXT DEFAULT 'processed',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Reporting and dashboard configurations
CREATE TABLE public.ai_genomics_reports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  report_type TEXT NOT NULL, -- 'comprehensive', 'disease_specific', 'population', 'clinician'
  report_config JSONB NOT NULL DEFAULT '{}',
  generated_data JSONB NOT NULL DEFAULT '{}',
  visualizations JSONB DEFAULT '{}',
  population_stratification JSONB DEFAULT '{}',
  actionable_insights JSONB DEFAULT '{}',
  clinical_recommendations JSONB DEFAULT '{}',
  report_status TEXT DEFAULT 'generated',
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.ai_genomics_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_genomics_risk_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_genomics_proneness_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_genomics_variants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_genomics_population_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_genomics_llm_finetuning_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_genomics_llm_training_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_genomics_cross_validation ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_genomics_rwd_integration ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ai_genomics_reports ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for user access
CREATE POLICY "Users can manage their own genomics data" ON public.ai_genomics_data FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage their own risk predictions" ON public.ai_genomics_risk_predictions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage their own proneness predictions" ON public.ai_genomics_proneness_predictions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage their own variants" ON public.ai_genomics_variants FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can view population analysis" ON public.ai_genomics_population_analysis FOR SELECT USING (true);
CREATE POLICY "Authorized users can manage LLM sessions" ON public.ai_genomics_llm_finetuning_sessions FOR ALL USING (auth.uid() = user_id AND (auth.jwt() ->> 'email') = ANY(ARRAY['asubramanian@trustr.ai', 'asubramanian@forecura.ai']));
CREATE POLICY "LLM training data access" ON public.ai_genomics_llm_training_data FOR ALL USING (EXISTS (SELECT 1 FROM ai_genomics_llm_finetuning_sessions WHERE id = session_id AND user_id = auth.uid()));
CREATE POLICY "Users can manage their cross-validation" ON public.ai_genomics_cross_validation FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage their RWD integration" ON public.ai_genomics_rwd_integration FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users can manage their reports" ON public.ai_genomics_reports FOR ALL USING (auth.uid() = user_id);

-- Create indexes for performance
CREATE INDEX idx_ai_genomics_data_user_id ON public.ai_genomics_data(user_id);
CREATE INDEX idx_ai_genomics_risk_predictions_user_id ON public.ai_genomics_risk_predictions(user_id);
CREATE INDEX idx_ai_genomics_variants_position ON public.ai_genomics_variants(chromosome, position);
CREATE INDEX idx_ai_genomics_population_demographics ON public.ai_genomics_population_analysis(ethnicity, region, gender);

-- Create update triggers
CREATE TRIGGER update_ai_genomics_data_updated_at BEFORE UPDATE ON public.ai_genomics_data FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ai_genomics_risk_predictions_updated_at BEFORE UPDATE ON public.ai_genomics_risk_predictions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ai_genomics_proneness_predictions_updated_at BEFORE UPDATE ON public.ai_genomics_proneness_predictions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ai_genomics_variants_updated_at BEFORE UPDATE ON public.ai_genomics_variants FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ai_genomics_llm_finetuning_sessions_updated_at BEFORE UPDATE ON public.ai_genomics_llm_finetuning_sessions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ai_genomics_reports_updated_at BEFORE UPDATE ON public.ai_genomics_reports FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();