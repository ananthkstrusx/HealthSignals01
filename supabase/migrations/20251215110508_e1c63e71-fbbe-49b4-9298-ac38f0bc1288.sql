-- Create QA Twin test scenarios table
CREATE TABLE public.qa_twin_test_scenarios (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  scenario_name TEXT NOT NULL,
  nlp_input TEXT NOT NULL,
  parsed_intent_graph JSONB NOT NULL DEFAULT '{}',
  target_modules TEXT[] NOT NULL DEFAULT '{}',
  test_type TEXT NOT NULL DEFAULT 'functional',
  priority TEXT DEFAULT 'medium',
  healthcare_sensitive BOOLEAN DEFAULT false,
  status TEXT NOT NULL DEFAULT 'draft',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create QA Twin test results table
CREATE TABLE public.qa_twin_test_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  scenario_id UUID REFERENCES public.qa_twin_test_scenarios(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  execution_start TIMESTAMP WITH TIME ZONE,
  execution_end TIMESTAMP WITH TIME ZONE,
  overall_status TEXT NOT NULL DEFAULT 'pending',
  functional_results JSONB DEFAULT '{}',
  security_results JSONB DEFAULT '{}',
  ai_validation_results JSONB DEFAULT '{}',
  affected_modules TEXT[] DEFAULT '{}',
  severity TEXT DEFAULT 'info',
  reproducible_steps JSONB DEFAULT '[]',
  vulnerability_classification JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create QA Twin detected issues table
CREATE TABLE public.qa_twin_detected_issues (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  result_id UUID REFERENCES public.qa_twin_test_results(id) ON DELETE CASCADE,
  scenario_id UUID REFERENCES public.qa_twin_test_scenarios(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  issue_type TEXT NOT NULL,
  module_id TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  severity TEXT NOT NULL DEFAULT 'medium',
  exploitability TEXT DEFAULT 'none',
  clinical_impact TEXT DEFAULT 'none',
  status TEXT NOT NULL DEFAULT 'open',
  suggested_fix JSONB DEFAULT '{}',
  fix_diff_preview TEXT,
  fix_applied_at TIMESTAMP WITH TIME ZONE,
  fix_applied_by UUID,
  retest_status TEXT,
  retest_result_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create QA Twin module health status table
CREATE TABLE public.qa_twin_module_health (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  module_id TEXT NOT NULL UNIQUE,
  module_name TEXT NOT NULL,
  functional_status TEXT NOT NULL DEFAULT 'unknown',
  security_status TEXT NOT NULL DEFAULT 'unknown',
  ai_status TEXT NOT NULL DEFAULT 'unknown',
  overall_status TEXT NOT NULL DEFAULT 'unknown',
  last_test_at TIMESTAMP WITH TIME ZONE,
  open_issues_count INTEGER DEFAULT 0,
  critical_issues_count INTEGER DEFAULT 0,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create QA Twin audit log table
CREATE TABLE public.qa_twin_audit_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id UUID,
  nlp_input TEXT,
  parsed_intent_graph JSONB,
  execution_context JSONB,
  module_versions JSONB,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.qa_twin_test_scenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qa_twin_test_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qa_twin_detected_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qa_twin_module_health ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.qa_twin_audit_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies - Super User only via user_roles table
CREATE POLICY "Super users can manage test scenarios"
  ON public.qa_twin_test_scenarios
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'super_user'
    )
  );

CREATE POLICY "Super users can manage test results"
  ON public.qa_twin_test_results
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'super_user'
    )
  );

CREATE POLICY "Super users can manage detected issues"
  ON public.qa_twin_detected_issues
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'super_user'
    )
  );

CREATE POLICY "Super users can view module health"
  ON public.qa_twin_module_health
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'super_user'
    )
  );

CREATE POLICY "Super users can view audit logs"
  ON public.qa_twin_audit_logs
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_roles.user_id = auth.uid()
      AND user_roles.role = 'super_user'
    )
  );

-- Seed initial module health data
INSERT INTO public.qa_twin_module_health (module_id, module_name, functional_status, security_status, ai_status, overall_status)
VALUES 
  ('vitalfusion-ai', 'VitalFusion AI', 'unknown', 'unknown', 'unknown', 'unknown'),
  ('twinsphere', 'TwinSphere', 'unknown', 'unknown', 'unknown', 'unknown'),
  ('ai-ecg', 'AI ECG', 'unknown', 'unknown', 'unknown', 'unknown'),
  ('ai-biomarkers', 'AI Biomarkers', 'unknown', 'unknown', 'unknown', 'unknown'),
  ('ai-respiratory', 'AI Respiratory', 'unknown', 'unknown', 'unknown', 'unknown'),
  ('ai-dermatology', 'AI Dermatology', 'unknown', 'unknown', 'unknown', 'unknown'),
  ('ai-cognitive', 'AI Cognitive', 'unknown', 'unknown', 'unknown', 'unknown'),
  ('ai-cancer', 'AI Cancer Intelligence', 'unknown', 'unknown', 'unknown', 'unknown'),
  ('ai-genomics', 'AI Genomics', 'unknown', 'unknown', 'unknown', 'unknown'),
  ('forecura-monitoring', 'Forecura Monitoring', 'unknown', 'unknown', 'unknown', 'unknown'),
  ('senior-care-hub', 'Senior Care Hub', 'unknown', 'unknown', 'unknown', 'unknown');