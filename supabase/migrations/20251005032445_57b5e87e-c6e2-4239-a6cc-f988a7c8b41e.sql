-- ECG Performance Metrics Tables for Sensitivity/Specificity Tracking

-- Table for storing per-condition performance metrics
CREATE TABLE IF NOT EXISTS public.ecg_performance_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  condition TEXT NOT NULL,
  test_set_name TEXT NOT NULL,
  test_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  -- Confusion Matrix
  true_positives INTEGER NOT NULL,
  false_positives INTEGER NOT NULL,
  true_negatives INTEGER NOT NULL,
  false_negatives INTEGER NOT NULL,
  
  -- Core Metrics
  sensitivity NUMERIC NOT NULL,
  sensitivity_ci_lower NUMERIC,
  sensitivity_ci_upper NUMERIC,
  specificity NUMERIC NOT NULL,
  specificity_ci_lower NUMERIC,
  specificity_ci_upper NUMERIC,
  ppv NUMERIC,
  npv NUMERIC,
  accuracy NUMERIC,
  f1_score NUMERIC,
  
  -- AUC Metrics
  roc_auc NUMERIC,
  roc_auc_ci_lower NUMERIC,
  roc_auc_ci_upper NUMERIC,
  pr_auc NUMERIC,
  
  -- Threshold & Configuration
  threshold NUMERIC NOT NULL,
  threshold_method TEXT NOT NULL, -- 'youden', 'fixed_spec_90', 'fixed_spec_95', 'fixed_sens_95', 'cost_sensitive'
  
  -- Population Info
  prevalence NUMERIC NOT NULL,
  total_samples INTEGER NOT NULL,
  site_id TEXT,
  device_model TEXT,
  
  -- Demographic Strata
  age_group TEXT,
  sex TEXT,
  ethnicity TEXT,
  
  -- Adjusted Metrics (for different prevalence)
  ppv_adjusted NUMERIC,
  npv_adjusted NUMERIC,
  target_prevalence NUMERIC,
  
  -- Metadata
  notes TEXT,
  evaluation_metadata JSONB DEFAULT '{}'::jsonb,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table for threshold configurations per condition
CREATE TABLE IF NOT EXISTS public.ecg_threshold_configs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  condition TEXT NOT NULL,
  
  -- Primary Operating Point
  active_threshold NUMERIC NOT NULL,
  threshold_method TEXT NOT NULL,
  
  -- Alternative Operating Points
  alternative_thresholds JSONB DEFAULT '[]'::jsonb, -- [{threshold, sens, spec, ppv, npv, use_case}]
  
  -- Thresholds at Fixed Points
  threshold_at_spec_90 NUMERIC,
  sens_at_spec_90 NUMERIC,
  threshold_at_spec_95 NUMERIC,
  sens_at_spec_95 NUMERIC,
  threshold_at_sens_95 NUMERIC,
  spec_at_sens_95 NUMERIC,
  
  -- Cost-Sensitive Weights (if applicable)
  fn_cost_weight NUMERIC DEFAULT 1.0,
  fp_cost_weight NUMERIC DEFAULT 1.0,
  
  -- Clinician Recommendations
  triage_threshold NUMERIC,
  confirmatory_threshold NUMERIC,
  
  -- Metadata
  last_calibrated TIMESTAMP WITH TIME ZONE,
  calibration_dataset TEXT,
  notes TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  UNIQUE(user_id, condition)
);

-- Table for evaluation test manifests
CREATE TABLE IF NOT EXISTS public.ecg_evaluation_manifests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  
  manifest_name TEXT NOT NULL,
  test_set_type TEXT NOT NULL, -- 'validation', 'test', 'external_site', 'post_deployment'
  
  -- Dataset Info
  site_id TEXT,
  date_range_start TIMESTAMP WITH TIME ZONE,
  date_range_end TIMESTAMP WITH TIME ZONE,
  device_models TEXT[],
  
  -- Sample Composition
  total_samples INTEGER NOT NULL,
  conditions_covered JSONB NOT NULL, -- {condition: {positive: N, negative: N, prevalence: P}}
  
  -- Demographic Stratification
  demographic_breakdown JSONB DEFAULT '{}'::jsonb,
  
  -- Quality Metrics
  ground_truth_method TEXT, -- 'cardiologist_consensus', 'cath_lab', 'holter_confirmation'
  consensus_reviewers INTEGER,
  inter_rater_agreement NUMERIC,
  
  -- Sample Size Calculations
  required_sample_sizes JSONB DEFAULT '{}'::jsonb, -- {condition: {target_ci_width: 0.05, required_positives: N, required_negatives: N}}
  
  -- Status
  status TEXT NOT NULL DEFAULT 'planned', -- 'planned', 'in_progress', 'complete', 'archived'
  completion_date TIMESTAMP WITH TIME ZONE,
  
  -- Metadata
  notes TEXT,
  manifest_metadata JSONB DEFAULT '{}'::jsonb,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table for monitoring alerts and drift detection
CREATE TABLE IF NOT EXISTS public.ecg_monitoring_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  
  alert_type TEXT NOT NULL, -- 'sensitivity_drop', 'specificity_drop', 'score_distribution_drift', 'site_variance'
  severity TEXT NOT NULL, -- 'info', 'warning', 'critical'
  
  condition TEXT NOT NULL,
  test_set_name TEXT,
  site_id TEXT,
  
  -- Metric Changes
  metric_name TEXT NOT NULL,
  baseline_value NUMERIC,
  current_value NUMERIC,
  change_magnitude NUMERIC,
  
  -- Statistical Tests
  statistical_test TEXT, -- 'ks_test', 'mmd', 'proportion_test'
  p_value NUMERIC,
  
  -- Affected Demographics
  affected_demographics JSONB DEFAULT '{}'::jsonb,
  
  -- Alert Details
  message TEXT NOT NULL,
  recommendation TEXT,
  
  -- Resolution
  acknowledged BOOLEAN DEFAULT false,
  acknowledged_by UUID,
  acknowledged_at TIMESTAMP WITH TIME ZONE,
  resolved BOOLEAN DEFAULT false,
  resolution_notes TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table for error analysis (FP/FN causes)
CREATE TABLE IF NOT EXISTS public.ecg_error_analysis (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  
  sample_id TEXT NOT NULL,
  ecg_analysis_id UUID,
  
  error_type TEXT NOT NULL, -- 'false_positive', 'false_negative'
  condition TEXT NOT NULL,
  
  -- Prediction Details
  predicted_score NUMERIC,
  threshold_used NUMERIC,
  ground_truth TEXT,
  
  -- Error Cause Analysis
  probable_causes JSONB DEFAULT '[]'::jsonb, -- [{cause: 'artifact', confidence: 0.8, explanation: '...'}]
  primary_cause TEXT,
  
  -- Feature Attribution
  top_features JSONB DEFAULT '[]'::jsonb, -- [{feature: 'ST_dev_V2', value: 2.3, importance: 0.9}]
  lead_contributions JSONB DEFAULT '{}'::jsonb,
  
  -- Mitigation Recommendations
  recommended_action TEXT, -- 'threshold_adjustment', 'synthetic_augmentation', 'manual_review', 'device_specific_model'
  mitigation_details TEXT,
  
  -- Demographics & Context
  patient_age INTEGER,
  patient_sex TEXT,
  device_model TEXT,
  site_id TEXT,
  
  -- Review Status
  reviewed BOOLEAN DEFAULT false,
  reviewer_notes TEXT,
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Table for ROC/PR curve data points
CREATE TABLE IF NOT EXISTS public.ecg_roc_pr_curves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  
  condition TEXT NOT NULL,
  test_set_name TEXT NOT NULL,
  evaluation_date TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  -- ROC Curve Points
  roc_curve_points JSONB NOT NULL, -- [{threshold: t, fpr: f, tpr: s}]
  
  -- PR Curve Points
  pr_curve_points JSONB NOT NULL, -- [{threshold: t, precision: p, recall: r}]
  
  -- Operating Points Marked
  marked_points JSONB DEFAULT '[]'::jsonb, -- [{name: 'youden', threshold: t, sens: s, spec: sp}]
  
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Indexes for performance
CREATE INDEX idx_ecg_performance_metrics_user_condition ON public.ecg_performance_metrics(user_id, condition);
CREATE INDEX idx_ecg_performance_metrics_test_date ON public.ecg_performance_metrics(test_date);
CREATE INDEX idx_ecg_threshold_configs_user_condition ON public.ecg_threshold_configs(user_id, condition);
CREATE INDEX idx_ecg_monitoring_alerts_user_unresolved ON public.ecg_monitoring_alerts(user_id, resolved) WHERE NOT resolved;
CREATE INDEX idx_ecg_error_analysis_user_condition ON public.ecg_error_analysis(user_id, condition, error_type);

-- Triggers for updated_at
CREATE TRIGGER update_ecg_performance_metrics_updated_at
  BEFORE UPDATE ON public.ecg_performance_metrics
  FOR EACH ROW
  EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_ecg_threshold_configs_updated_at
  BEFORE UPDATE ON public.ecg_threshold_configs
  FOR EACH ROW
  EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_ecg_evaluation_manifests_updated_at
  BEFORE UPDATE ON public.ecg_evaluation_manifests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_ecg_monitoring_alerts_updated_at
  BEFORE UPDATE ON public.ecg_monitoring_alerts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_ecg_error_analysis_updated_at
  BEFORE UPDATE ON public.ecg_error_analysis
  FOR EACH ROW
  EXECUTE FUNCTION public.update_modified_column();

-- RLS Policies
ALTER TABLE public.ecg_performance_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecg_threshold_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecg_evaluation_manifests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecg_monitoring_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecg_error_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecg_roc_pr_curves ENABLE ROW LEVEL SECURITY;

-- Performance Metrics Policies
CREATE POLICY "Users can view their own performance metrics"
  ON public.ecg_performance_metrics FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own performance metrics"
  ON public.ecg_performance_metrics FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own performance metrics"
  ON public.ecg_performance_metrics FOR UPDATE
  USING (auth.uid() = user_id);

-- Threshold Configs Policies
CREATE POLICY "Users can view their own threshold configs"
  ON public.ecg_threshold_configs FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own threshold configs"
  ON public.ecg_threshold_configs FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own threshold configs"
  ON public.ecg_threshold_configs FOR UPDATE
  USING (auth.uid() = user_id);

-- Evaluation Manifests Policies
CREATE POLICY "Users can view their own evaluation manifests"
  ON public.ecg_evaluation_manifests FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own evaluation manifests"
  ON public.ecg_evaluation_manifests FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own evaluation manifests"
  ON public.ecg_evaluation_manifests FOR UPDATE
  USING (auth.uid() = user_id);

-- Monitoring Alerts Policies
CREATE POLICY "Users can view their own monitoring alerts"
  ON public.ecg_monitoring_alerts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own monitoring alerts"
  ON public.ecg_monitoring_alerts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own monitoring alerts"
  ON public.ecg_monitoring_alerts FOR UPDATE
  USING (auth.uid() = user_id);

-- Error Analysis Policies
CREATE POLICY "Users can view their own error analysis"
  ON public.ecg_error_analysis FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own error analysis"
  ON public.ecg_error_analysis FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own error analysis"
  ON public.ecg_error_analysis FOR UPDATE
  USING (auth.uid() = user_id);

-- ROC/PR Curves Policies
CREATE POLICY "Users can view their own ROC/PR curves"
  ON public.ecg_roc_pr_curves FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own ROC/PR curves"
  ON public.ecg_roc_pr_curves FOR INSERT
  WITH CHECK (auth.uid() = user_id);