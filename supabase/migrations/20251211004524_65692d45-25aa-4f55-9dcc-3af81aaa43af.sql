-- =====================================================
-- FORECURA TWINSPHERE™ - Universal Digital Twin Module
-- =====================================================

-- 1. Security definer function for TwinSphere access
CREATE OR REPLACE FUNCTION public.can_view_twinsphere_patient(target_patient_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- User viewing their own data
  IF auth.uid() = target_patient_id THEN
    RETURN TRUE;
  END IF;
  
  -- Admins can view all
  IF EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('super_user', 'org_admin')) THEN
    RETURN TRUE;
  END IF;
  
  -- Medical staff can view patients
  IF EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('physician', 'nurse', 'pa_admin', 'medical_provider')) THEN
    RETURN TRUE;
  END IF;
  
  -- Family members can view linked seniors
  IF EXISTS (
    SELECT 1 FROM senior_family_members 
    WHERE family_member_id = auth.uid() 
    AND senior_id = target_patient_id 
    AND status = 'approved'
  ) THEN
    RETURN TRUE;
  END IF;
  
  RETURN FALSE;
END;
$$;

-- 2. TwinSphere Patient Models
CREATE TABLE IF NOT EXISTS public.twinsphere_patient_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  model_version TEXT DEFAULT '1.0',
  organ_systems JSONB DEFAULT '{}',
  baseline_parameters JSONB DEFAULT '{}',
  personalized_coefficients JSONB DEFAULT '{}',
  model_confidence DECIMAL(5,4) DEFAULT 0.0,
  calibration_source TEXT DEFAULT 'vitalfusion',
  last_calibrated_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. TwinSphere State Snapshots
CREATE TABLE IF NOT EXISTS public.twinsphere_state_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  model_id UUID REFERENCES public.twinsphere_patient_models(id) ON DELETE CASCADE,
  state_vector JSONB DEFAULT '{}',
  organ_scores JSONB DEFAULT '{}',
  stability_index DECIMAL(5,2) DEFAULT 0.0,
  inter_system_coupling JSONB DEFAULT '{}',
  confidence_intervals JSONB DEFAULT '{}',
  snapshot_source TEXT DEFAULT 'realtime',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. TwinSphere Predictions
CREATE TABLE IF NOT EXISTS public.twinsphere_predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  model_id UUID REFERENCES public.twinsphere_patient_models(id) ON DELETE CASCADE,
  prediction_horizon TEXT NOT NULL,
  predicted_state JSONB DEFAULT '{}',
  risk_scores JSONB DEFAULT '{}',
  confidence_bounds JSONB DEFAULT '{}',
  causal_factors JSONB DEFAULT '{}',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. TwinSphere Causal Graph
CREATE TABLE IF NOT EXISTS public.twinsphere_causal_graph (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  graph_nodes JSONB DEFAULT '[]',
  graph_edges JSONB DEFAULT '[]',
  intervention_effects JSONB DEFAULT '{}',
  last_computed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. TwinSphere Simulations
CREATE TABLE IF NOT EXISTS public.twinsphere_simulations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  model_id UUID REFERENCES public.twinsphere_patient_models(id) ON DELETE CASCADE,
  simulation_type TEXT NOT NULL,
  input_parameters JSONB DEFAULT '{}',
  simulation_results JSONB DEFAULT '{}',
  outcome_trajectories JSONB DEFAULT '[]',
  created_by UUID REFERENCES public.profiles(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. TwinSphere LLM Reports
CREATE TABLE IF NOT EXISTS public.twinsphere_llm_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  model_id UUID REFERENCES public.twinsphere_patient_models(id) ON DELETE CASCADE,
  report_type TEXT NOT NULL,
  report_content TEXT,
  structured_findings JSONB DEFAULT '{}',
  recommendations JSONB DEFAULT '[]',
  patient_friendly_summary TEXT,
  llm_model_used TEXT DEFAULT 'gemini-2.5-flash',
  confidence_score DECIMAL(5,4),
  reviewed_by UUID REFERENCES public.profiles(id),
  reviewed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS on all tables
ALTER TABLE public.twinsphere_patient_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.twinsphere_state_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.twinsphere_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.twinsphere_causal_graph ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.twinsphere_simulations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.twinsphere_llm_reports ENABLE ROW LEVEL SECURITY;

-- RLS Policies for twinsphere_patient_models
CREATE POLICY "twinsphere_models_select" ON public.twinsphere_patient_models
  FOR SELECT USING (public.can_view_twinsphere_patient(patient_id));

CREATE POLICY "twinsphere_models_insert" ON public.twinsphere_patient_models
  FOR INSERT WITH CHECK (auth.uid() = patient_id OR public.is_admin_or_super_user());

CREATE POLICY "twinsphere_models_update" ON public.twinsphere_patient_models
  FOR UPDATE USING (public.can_view_twinsphere_patient(patient_id));

-- RLS Policies for twinsphere_state_snapshots
CREATE POLICY "twinsphere_snapshots_select" ON public.twinsphere_state_snapshots
  FOR SELECT USING (public.can_view_twinsphere_patient(patient_id));

CREATE POLICY "twinsphere_snapshots_insert" ON public.twinsphere_state_snapshots
  FOR INSERT WITH CHECK (public.can_view_twinsphere_patient(patient_id));

-- RLS Policies for twinsphere_predictions
CREATE POLICY "twinsphere_predictions_select" ON public.twinsphere_predictions
  FOR SELECT USING (public.can_view_twinsphere_patient(patient_id));

CREATE POLICY "twinsphere_predictions_insert" ON public.twinsphere_predictions
  FOR INSERT WITH CHECK (public.can_view_twinsphere_patient(patient_id));

-- RLS Policies for twinsphere_causal_graph
CREATE POLICY "twinsphere_causal_select" ON public.twinsphere_causal_graph
  FOR SELECT USING (public.can_view_twinsphere_patient(patient_id));

CREATE POLICY "twinsphere_causal_insert" ON public.twinsphere_causal_graph
  FOR INSERT WITH CHECK (public.can_view_twinsphere_patient(patient_id));

-- RLS Policies for twinsphere_simulations
CREATE POLICY "twinsphere_simulations_select" ON public.twinsphere_simulations
  FOR SELECT USING (public.can_view_twinsphere_patient(patient_id));

CREATE POLICY "twinsphere_simulations_insert" ON public.twinsphere_simulations
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('physician', 'nurse', 'pa_admin', 'org_admin', 'super_user'))
  );

-- RLS Policies for twinsphere_llm_reports
CREATE POLICY "twinsphere_reports_select" ON public.twinsphere_llm_reports
  FOR SELECT USING (public.can_view_twinsphere_patient(patient_id));

CREATE POLICY "twinsphere_reports_insert" ON public.twinsphere_llm_reports
  FOR INSERT WITH CHECK (
    EXISTS (SELECT 1 FROM user_roles WHERE user_id = auth.uid() AND role IN ('physician', 'nurse', 'pa_admin', 'org_admin', 'super_user'))
  );

CREATE POLICY "twinsphere_reports_update" ON public.twinsphere_llm_reports
  FOR UPDATE USING (public.can_view_twinsphere_patient(patient_id));

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_twinsphere_models_patient ON public.twinsphere_patient_models(patient_id);
CREATE INDEX IF NOT EXISTS idx_twinsphere_snapshots_patient ON public.twinsphere_state_snapshots(patient_id);
CREATE INDEX IF NOT EXISTS idx_twinsphere_snapshots_model ON public.twinsphere_state_snapshots(model_id);
CREATE INDEX IF NOT EXISTS idx_twinsphere_predictions_patient ON public.twinsphere_predictions(patient_id);
CREATE INDEX IF NOT EXISTS idx_twinsphere_predictions_horizon ON public.twinsphere_predictions(prediction_horizon);
CREATE INDEX IF NOT EXISTS idx_twinsphere_simulations_patient ON public.twinsphere_simulations(patient_id);
CREATE INDEX IF NOT EXISTS idx_twinsphere_reports_patient ON public.twinsphere_llm_reports(patient_id);

-- Trigger for updated_at
CREATE TRIGGER update_twinsphere_models_updated_at
  BEFORE UPDATE ON public.twinsphere_patient_models
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();