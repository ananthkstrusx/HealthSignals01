
-- =============================================
-- Migration A: RAG + Context Tables
-- =============================================

CREATE TABLE public.acuvital_context_embeddings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  embedding JSONB DEFAULT '[]'::jsonb,
  searchable_text TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_context_embeddings_entity ON public.acuvital_context_embeddings(entity_type, entity_id);
CREATE INDEX idx_context_embeddings_search ON public.acuvital_context_embeddings USING gin(to_tsvector('english', coalesce(searchable_text, '')));

ALTER TABLE public.acuvital_context_embeddings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own context embeddings"
  ON public.acuvital_context_embeddings FOR SELECT TO authenticated
  USING (entity_id = auth.uid() OR public.is_privileged_user(auth.uid()));

CREATE POLICY "System can insert context embeddings"
  ON public.acuvital_context_embeddings FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE TABLE public.acuvital_context_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  entity_type TEXT NOT NULL,
  entity_id UUID NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  structured_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_context_docs_entity ON public.acuvital_context_documents(entity_type, entity_id);
CREATE INDEX idx_context_docs_search ON public.acuvital_context_documents USING gin(to_tsvector('english', coalesce(content, '')));

ALTER TABLE public.acuvital_context_documents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own context documents"
  ON public.acuvital_context_documents FOR SELECT TO authenticated
  USING (entity_id = auth.uid() OR public.is_privileged_user(auth.uid()));

CREATE POLICY "System can insert context documents"
  ON public.acuvital_context_documents FOR INSERT TO authenticated
  WITH CHECK (true);

-- =============================================
-- Migration B: Agent + Graph + Explainability
-- =============================================

CREATE TABLE public.acuvital_decision_policies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  condition TEXT NOT NULL,
  action JSONB NOT NULL DEFAULT '{}'::jsonb,
  severity TEXT NOT NULL DEFAULT 'medium',
  version TEXT NOT NULL DEFAULT '1.0.0',
  active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.acuvital_decision_policies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read active policies"
  ON public.acuvital_decision_policies FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Super users can manage policies"
  ON public.acuvital_decision_policies FOR ALL TO authenticated
  USING (public.is_privileged_user(auth.uid()));

CREATE TABLE public.acuvital_graph_nodes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL,
  label TEXT NOT NULL,
  properties JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.acuvital_graph_nodes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read graph nodes"
  ON public.acuvital_graph_nodes FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Super users can manage graph nodes"
  ON public.acuvital_graph_nodes FOR ALL TO authenticated
  USING (public.is_privileged_user(auth.uid()));

CREATE TABLE public.acuvital_graph_edges (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_id UUID NOT NULL REFERENCES public.acuvital_graph_nodes(id) ON DELETE CASCADE,
  target_id UUID NOT NULL REFERENCES public.acuvital_graph_nodes(id) ON DELETE CASCADE,
  relation TEXT NOT NULL,
  weight FLOAT DEFAULT 1.0,
  properties JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_graph_edges_source ON public.acuvital_graph_edges(source_id);
CREATE INDEX idx_graph_edges_target ON public.acuvital_graph_edges(target_id);

ALTER TABLE public.acuvital_graph_edges ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read graph edges"
  ON public.acuvital_graph_edges FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Super users can manage graph edges"
  ON public.acuvital_graph_edges FOR ALL TO authenticated
  USING (public.is_privileged_user(auth.uid()));

CREATE TABLE public.acuvital_explanations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL,
  scan_id UUID,
  explanation JSONB NOT NULL DEFAULT '{}'::jsonb,
  decision_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_explanations_patient ON public.acuvital_explanations(patient_id);

ALTER TABLE public.acuvital_explanations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own explanations"
  ON public.acuvital_explanations FOR SELECT TO authenticated
  USING (patient_id = auth.uid() OR public.is_privileged_user(auth.uid()));

CREATE POLICY "System can insert explanations"
  ON public.acuvital_explanations FOR INSERT TO authenticated
  WITH CHECK (true);

-- =============================================
-- Migration C: Model Registry + Inference Log
-- =============================================

CREATE TABLE public.acuvital_model_registry (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_type TEXT NOT NULL,
  version TEXT NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(model_type, version)
);

ALTER TABLE public.acuvital_model_registry ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated can read model registry"
  ON public.acuvital_model_registry FOR SELECT TO authenticated
  USING (true);

CREATE POLICY "Super users can manage model registry"
  ON public.acuvital_model_registry FOR ALL TO authenticated
  USING (public.is_privileged_user(auth.uid()));

CREATE TABLE public.acuvital_inference_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL,
  coefficient_version TEXT NOT NULL DEFAULT '1.0.0',
  synthetic_run_version TEXT,
  decision JSONB,
  explanation JSONB,
  signals_snapshot JSONB,
  context_used JSONB,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_inference_log_patient ON public.acuvital_inference_log(patient_id);
CREATE INDEX idx_inference_log_created ON public.acuvital_inference_log(created_at DESC);

ALTER TABLE public.acuvital_inference_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own inference logs"
  ON public.acuvital_inference_log FOR SELECT TO authenticated
  USING (patient_id = auth.uid() OR public.is_privileged_user(auth.uid()));

CREATE POLICY "System can insert inference logs"
  ON public.acuvital_inference_log FOR INSERT TO authenticated
  WITH CHECK (true);

-- =============================================
-- Migration D: Seed Decision Policies + Graph
-- =============================================

-- Decision Policies
INSERT INTO public.acuvital_decision_policies (condition, action, severity, version) VALUES
  ('HRV_DROP', '{"type":"ALERT","target":"clinician","message":"Significant HRV decrease detected"}', 'high', '1.0.0'),
  ('SPO2_LOW', '{"type":"ALERT","target":"clinician","message":"SpO2 below safe threshold"}', 'critical', '1.0.0'),
  ('TRAJECTORY_BREACH', '{"type":"FLAG","target":"review_queue","message":"Trajectory threshold exceeded"}', 'high', '1.0.0'),
  ('HIGH_BMI && HRV_DROP', '{"type":"ESCALATE","target":"physician","message":"Metabolic risk with autonomic dysfunction"}', 'critical', '1.0.0'),
  ('HIGH_BMI && SPO2_LOW', '{"type":"ESCALATE","target":"physician","message":"Obesity-related respiratory compromise"}', 'critical', '1.0.0'),
  ('HR_ELEVATED', '{"type":"MONITOR","target":"dashboard","message":"Elevated heart rate detected"}', 'medium', '1.0.0'),
  ('HR_ELEVATED && HRV_DROP', '{"type":"ALERT","target":"clinician","message":"Tachycardia with reduced variability"}', 'high', '1.0.0'),
  ('BP_SYS_HIGH', '{"type":"ALERT","target":"clinician","message":"Systolic hypertension detected"}', 'high', '1.0.0'),
  ('BP_SYS_HIGH && HR_ELEVATED', '{"type":"ESCALATE","target":"physician","message":"Hypertensive crisis risk"}', 'critical', '1.0.0'),
  ('GLUCOSE_HIGH', '{"type":"MONITOR","target":"dashboard","message":"Elevated blood glucose"}', 'medium', '1.0.0'),
  ('GLUCOSE_HIGH && HBA1C_HIGH', '{"type":"ALERT","target":"clinician","message":"Persistent hyperglycemia pattern"}', 'high', '1.0.0'),
  ('RR_ABNORMAL', '{"type":"MONITOR","target":"dashboard","message":"Abnormal respiratory rate"}', 'medium', '1.0.0'),
  ('RR_ABNORMAL && SPO2_LOW', '{"type":"ESCALATE","target":"physician","message":"Respiratory failure indicators"}', 'critical', '1.0.0'),
  ('TEMP_ELEVATED', '{"type":"MONITOR","target":"dashboard","message":"Elevated temperature"}', 'low', '1.0.0'),
  ('TEMP_ELEVATED && HR_ELEVATED', '{"type":"ALERT","target":"clinician","message":"Fever with tachycardia — infection risk"}', 'high', '1.0.0'),
  ('CHOLESTEROL_HIGH', '{"type":"MONITOR","target":"dashboard","message":"Elevated cholesterol levels"}', 'medium', '1.0.0'),
  ('HEMOGLOBIN_LOW', '{"type":"ALERT","target":"clinician","message":"Possible anemia detected"}', 'high', '1.0.0'),
  ('CPHI_LOW', '{"type":"ALERT","target":"clinician","message":"Overall health index critically low"}', 'high', '1.0.0'),
  ('CPHI_LOW && TRAJECTORY_BREACH', '{"type":"ESCALATE","target":"physician","message":"Declining health trajectory with low CPHI"}', 'critical', '1.0.0'),
  ('AUTONOMIC_IMBALANCE', '{"type":"MONITOR","target":"dashboard","message":"Autonomic nervous system imbalance"}', 'medium', '1.0.0');

-- Graph Nodes (core signals + derived concepts)
INSERT INTO public.acuvital_graph_nodes (id, type, label, properties) VALUES
  ('a0000001-0000-0000-0000-000000000001', 'signal', 'HR', '{"unit":"bpm","normal_range":[60,100],"domain":"cardiovascular"}'),
  ('a0000001-0000-0000-0000-000000000002', 'signal', 'HRV', '{"unit":"ms","normal_range":[20,200],"domain":"autonomic"}'),
  ('a0000001-0000-0000-0000-000000000003', 'signal', 'SpO2', '{"unit":"%","normal_range":[95,100],"domain":"respiratory"}'),
  ('a0000001-0000-0000-0000-000000000004', 'signal', 'RR', '{"unit":"brpm","normal_range":[12,20],"domain":"respiratory"}'),
  ('a0000001-0000-0000-0000-000000000005', 'signal', 'BP_SYS', '{"unit":"mmHg","normal_range":[90,140],"domain":"cardiovascular"}'),
  ('a0000001-0000-0000-0000-000000000006', 'signal', 'BP_DIA', '{"unit":"mmHg","normal_range":[60,90],"domain":"cardiovascular"}'),
  ('a0000001-0000-0000-0000-000000000007', 'signal', 'Glucose', '{"unit":"mg/dL","normal_range":[70,140],"domain":"metabolic"}'),
  ('a0000001-0000-0000-0000-000000000008', 'signal', 'HbA1c', '{"unit":"%","normal_range":[4.0,5.7],"domain":"metabolic"}'),
  ('a0000001-0000-0000-0000-000000000009', 'signal', 'Cholesterol', '{"unit":"mg/dL","normal_range":[0,200],"domain":"metabolic"}'),
  ('a0000001-0000-0000-0000-000000000010', 'signal', 'Temperature', '{"unit":"°C","normal_range":[36.1,37.2],"domain":"thermoregulation"}'),
  ('a0000001-0000-0000-0000-000000000011', 'signal', 'Hemoglobin', '{"unit":"g/dL","normal_range":[12.0,17.5],"domain":"hematologic"}'),
  ('a0000001-0000-0000-0000-000000000012', 'condition', 'Autonomic_Balance', '{"description":"Sympatho-vagal equilibrium state"}'),
  ('a0000001-0000-0000-0000-000000000013', 'condition', 'Metabolic_Risk', '{"description":"Composite metabolic syndrome risk"}'),
  ('a0000001-0000-0000-0000-000000000014', 'condition', 'Respiratory_Coupling', '{"description":"Cardiorespiratory coupling efficiency"}'),
  ('a0000001-0000-0000-0000-000000000015', 'composite', 'CPHI', '{"description":"Comprehensive Preventive Health Intelligence score"}');

-- Graph Edges (physiological relationships with literature-based weights)
INSERT INTO public.acuvital_graph_edges (source_id, target_id, relation, weight, properties) VALUES
  -- HRV → Autonomic Balance (primary driver)
  ('a0000001-0000-0000-0000-000000000002', 'a0000001-0000-0000-0000-000000000012', 'drives', 0.9, '{"evidence":"Task Force ESC/NASPE 1996"}'),
  -- HR → Autonomic Balance (inverse)
  ('a0000001-0000-0000-0000-000000000001', 'a0000001-0000-0000-0000-000000000012', 'inversely_influences', 0.6, '{"evidence":"Elevated resting HR indicates sympathetic dominance"}'),
  -- Autonomic Balance → Metabolic Risk
  ('a0000001-0000-0000-0000-000000000012', 'a0000001-0000-0000-0000-000000000013', 'influences', 0.7, '{"evidence":"Autonomic dysfunction precedes metabolic syndrome"}'),
  -- Glucose → Metabolic Risk
  ('a0000001-0000-0000-0000-000000000007', 'a0000001-0000-0000-0000-000000000013', 'drives', 0.85, '{"evidence":"Fasting glucose is primary metabolic marker"}'),
  -- HbA1c → Metabolic Risk
  ('a0000001-0000-0000-0000-000000000008', 'a0000001-0000-0000-0000-000000000013', 'drives', 0.9, '{"evidence":"HbA1c reflects 90-day glycemic control"}'),
  -- Cholesterol → Metabolic Risk
  ('a0000001-0000-0000-0000-000000000009', 'a0000001-0000-0000-0000-000000000013', 'influences', 0.75, '{"evidence":"Dyslipidemia component of metabolic syndrome"}'),
  -- SpO2 → Respiratory Coupling
  ('a0000001-0000-0000-0000-000000000003', 'a0000001-0000-0000-0000-000000000014', 'drives', 0.85, '{"evidence":"SpO2 reflects gas exchange efficiency"}'),
  -- RR → Respiratory Coupling
  ('a0000001-0000-0000-0000-000000000004', 'a0000001-0000-0000-0000-000000000014', 'influences', 0.7, '{"evidence":"Respiratory rate modulates vagal tone"}'),
  -- HR → Respiratory Coupling (RSA)
  ('a0000001-0000-0000-0000-000000000001', 'a0000001-0000-0000-0000-000000000014', 'modulates', 0.5, '{"evidence":"Respiratory sinus arrhythmia"}'),
  -- BP → Metabolic Risk
  ('a0000001-0000-0000-0000-000000000005', 'a0000001-0000-0000-0000-000000000013', 'influences', 0.7, '{"evidence":"Hypertension component of metabolic syndrome"}'),
  -- BP → Autonomic Balance (baroreflex)
  ('a0000001-0000-0000-0000-000000000005', 'a0000001-0000-0000-0000-000000000012', 'modulates', 0.55, '{"evidence":"Baroreflex sensitivity"}'),
  -- Temperature → HR
  ('a0000001-0000-0000-0000-000000000010', 'a0000001-0000-0000-0000-000000000001', 'influences', 0.4, '{"evidence":"~10 bpm per °C fever"}'),
  -- Hemoglobin → SpO2
  ('a0000001-0000-0000-0000-000000000011', 'a0000001-0000-0000-0000-000000000003', 'influences', 0.6, '{"evidence":"Hemoglobin is O2 carrier; anemia affects SpO2 accuracy"}'),
  -- Hemoglobin → Metabolic Risk
  ('a0000001-0000-0000-0000-000000000011', 'a0000001-0000-0000-0000-000000000013', 'influences', 0.45, '{"evidence":"Anemia correlates with metabolic stress"}'),
  -- Respiratory Coupling → Autonomic Balance
  ('a0000001-0000-0000-0000-000000000014', 'a0000001-0000-0000-0000-000000000012', 'modulates', 0.6, '{"evidence":"Cardiorespiratory coupling reflects autonomic tone"}'),
  -- BP_DIA → Metabolic Risk
  ('a0000001-0000-0000-0000-000000000006', 'a0000001-0000-0000-0000-000000000013', 'influences', 0.55, '{"evidence":"Diastolic pressure reflects peripheral resistance"}'),
  -- Autonomic Balance → CPHI
  ('a0000001-0000-0000-0000-000000000012', 'a0000001-0000-0000-0000-000000000015', 'contributes', 0.8, '{"evidence":"Autonomic health is core CPHI component"}'),
  -- Metabolic Risk → CPHI (inverse)
  ('a0000001-0000-0000-0000-000000000013', 'a0000001-0000-0000-0000-000000000015', 'inversely_contributes', 0.85, '{"evidence":"Higher metabolic risk lowers CPHI"}'),
  -- Respiratory Coupling → CPHI
  ('a0000001-0000-0000-0000-000000000014', 'a0000001-0000-0000-0000-000000000015', 'contributes', 0.7, '{"evidence":"Respiratory health contributes to overall score"}'),
  -- HR → CPHI
  ('a0000001-0000-0000-0000-000000000001', 'a0000001-0000-0000-0000-000000000015', 'contributes', 0.5, '{"evidence":"Resting HR reflects cardiovascular fitness"}'),
  -- HRV → CPHI
  ('a0000001-0000-0000-0000-000000000002', 'a0000001-0000-0000-0000-000000000015', 'contributes', 0.75, '{"evidence":"HRV is key resilience and stress marker"}'),
  -- Temperature → CPHI
  ('a0000001-0000-0000-0000-000000000010', 'a0000001-0000-0000-0000-000000000015', 'contributes', 0.3, '{"evidence":"Temperature homeostasis baseline"}'),
  -- RR → Autonomic Balance
  ('a0000001-0000-0000-0000-000000000004', 'a0000001-0000-0000-0000-000000000012', 'modulates', 0.45, '{"evidence":"Slow breathing enhances vagal tone"}'),
  -- Glucose → CPHI
  ('a0000001-0000-0000-0000-000000000007', 'a0000001-0000-0000-0000-000000000015', 'inversely_contributes', 0.5, '{"evidence":"Hyperglycemia negatively impacts CPHI"}'),
  -- Hemoglobin → CPHI
  ('a0000001-0000-0000-0000-000000000011', 'a0000001-0000-0000-0000-000000000015', 'contributes', 0.4, '{"evidence":"Adequate hemoglobin supports overall health"}');
