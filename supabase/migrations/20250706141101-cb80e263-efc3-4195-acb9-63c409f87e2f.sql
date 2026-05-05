
-- Create table for agentic ECG workflows
CREATE TABLE public.agentic_ecg_workflows (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  ecg_analysis_id UUID REFERENCES public.ai_ecg_analyses(id),
  workflow_name TEXT NOT NULL DEFAULT 'ECG Agentic Analysis',
  workflow_status TEXT NOT NULL DEFAULT 'pending' CHECK (workflow_status IN ('pending', 'in_progress', 'completed', 'failed')),
  signal_quality_score NUMERIC,
  escalation_triggered BOOLEAN DEFAULT false,
  escalation_reason TEXT,
  workflow_metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE
);

-- Create table for agentic workflow steps
CREATE TABLE public.agentic_workflow_steps (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workflow_id UUID NOT NULL REFERENCES public.agentic_ecg_workflows(id) ON DELETE CASCADE,
  step_name TEXT NOT NULL,
  step_type TEXT NOT NULL CHECK (step_type IN ('preprocessing', 'signal_quality', 'analysis', 'rule_evaluation', 'interpretation', 'escalation')),
  agent_reasoning TEXT,
  input_data JSONB DEFAULT '{}',
  output_data JSONB DEFAULT '{}',
  execution_time_ms INTEGER,
  step_status TEXT NOT NULL DEFAULT 'pending' CHECK (step_status IN ('pending', 'completed', 'failed', 'skipped')),
  step_order INTEGER NOT NULL,
  captum_attributions JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for clinical rules and logic
CREATE TABLE public.ecg_clinical_rules (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  rule_name TEXT NOT NULL,
  rule_description TEXT,
  condition_logic JSONB NOT NULL,
  action_type TEXT NOT NULL CHECK (action_type IN ('escalate', 'alert', 'recommend', 'flag')),
  escalation_target TEXT,
  priority_level TEXT DEFAULT 'medium' CHECK (priority_level IN ('low', 'medium', 'high', 'critical')),
  is_active BOOLEAN DEFAULT true,
  melanin_aware BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create table for agentic analysis results
CREATE TABLE public.agentic_ecg_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  workflow_id UUID NOT NULL REFERENCES public.agentic_ecg_workflows(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  clinical_interpretation TEXT,
  risk_stratification JSONB DEFAULT '{}',
  escalation_recommendations JSONB DEFAULT '[]',
  model_explanations JSONB DEFAULT '{}',
  captum_insights JSONB DEFAULT '{}',
  logitech_rules_fired JSONB DEFAULT '[]',
  ag2_reasoning_chain JSONB DEFAULT '{}',
  fairness_calibration JSONB DEFAULT '{}',
  overall_confidence NUMERIC,
  requires_human_review BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.agentic_ecg_workflows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agentic_workflow_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ecg_clinical_rules ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agentic_ecg_results ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own agentic workflows" 
  ON public.agentic_ecg_workflows 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own agentic workflows" 
  ON public.agentic_ecg_workflows 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own agentic workflows" 
  ON public.agentic_ecg_workflows 
  FOR UPDATE 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view workflow steps for their workflows" 
  ON public.agentic_workflow_steps 
  FOR SELECT 
  USING (EXISTS (
    SELECT 1 FROM agentic_ecg_workflows 
    WHERE id = workflow_id AND user_id = auth.uid()
  ));

CREATE POLICY "System can manage workflow steps" 
  ON public.agentic_workflow_steps 
  FOR ALL 
  USING (true)
  WITH CHECK (true);

CREATE POLICY "Everyone can view active clinical rules" 
  ON public.ecg_clinical_rules 
  FOR SELECT 
  USING (is_active = true);

CREATE POLICY "Admins can manage clinical rules" 
  ON public.ecg_clinical_rules 
  FOR ALL 
  USING (EXISTS (
    SELECT 1 FROM profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  ));

CREATE POLICY "Users can view their agentic results" 
  ON public.agentic_ecg_results 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "System can create agentic results" 
  ON public.agentic_ecg_results 
  FOR INSERT 
  WITH CHECK (true);

CREATE POLICY "System can update agentic results" 
  ON public.agentic_ecg_results 
  FOR UPDATE 
  USING (true);

-- Create indexes
CREATE INDEX idx_agentic_ecg_workflows_user_id ON public.agentic_ecg_workflows(user_id);
CREATE INDEX idx_agentic_ecg_workflows_status ON public.agentic_ecg_workflows(workflow_status);
CREATE INDEX idx_agentic_workflow_steps_workflow_id ON public.agentic_workflow_steps(workflow_id);
CREATE INDEX idx_agentic_workflow_steps_order ON public.agentic_workflow_steps(workflow_id, step_order);
CREATE INDEX idx_agentic_ecg_results_workflow_id ON public.agentic_ecg_results(workflow_id);
CREATE INDEX idx_agentic_ecg_results_user_id ON public.agentic_ecg_results(user_id);

-- Create update triggers
CREATE TRIGGER update_agentic_ecg_workflows_updated_at
  BEFORE UPDATE ON public.agentic_ecg_workflows
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_agentic_workflow_steps_updated_at
  BEFORE UPDATE ON public.agentic_workflow_steps
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_ecg_clinical_rules_updated_at
  BEFORE UPDATE ON public.ecg_clinical_rules
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

CREATE TRIGGER update_agentic_ecg_results_updated_at
  BEFORE UPDATE ON public.agentic_ecg_results
  FOR EACH ROW EXECUTE FUNCTION public.update_modified_column();

-- Insert default clinical rules
INSERT INTO public.ecg_clinical_rules (rule_name, rule_description, condition_logic, action_type, escalation_target, priority_level, melanin_aware) VALUES
('QTc Prolongation Critical', 'Critical QTc prolongation requiring immediate attention', 
 '{"condition": "QTc > 500", "additional_factors": ["medication_check", "syncope_history"]}', 
 'escalate', 'cardiology', 'critical', false),
 
('Arrhythmia with Syncope', 'Arrhythmia detection with syncope history', 
 '{"condition": "arrhythmia_detected", "history": ["syncope", "falls"]}', 
 'escalate', 'emergency', 'high', false),
 
('Melanin-Aware ST Analysis', 'ST segment analysis with melanin calibration', 
 '{"condition": "ST_changes", "calibration": "melanin_index"}', 
 'flag', 'review', 'medium', true),
 
('Antipsychotic QTc Monitor', 'QTc monitoring for patients on antipsychotics', 
 '{"condition": "QTc > 450", "medications": ["antipsychotics"]}', 
 'escalate', 'psychiatry_cardiology', 'high', false),
 
('Heart Rate Variability Alert', 'Abnormal HRV patterns requiring review', 
 '{"condition": "HRV_abnormal", "threshold": "2_std_dev"}', 
 'recommend', 'follow_up', 'medium', false);
