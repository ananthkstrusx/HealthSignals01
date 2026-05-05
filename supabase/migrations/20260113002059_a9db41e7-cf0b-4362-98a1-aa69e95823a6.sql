-- VitalFusion Pipeline Audit Table
-- Captures raw (pre-governance) and processed (post-governance) values for all domains
-- Enables debugging, compliance, and understanding of suppression logic

CREATE TABLE public.vitalfusion_pipeline_audit (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  session_id TEXT NOT NULL,
  scan_timestamp TIMESTAMPTZ NOT NULL DEFAULT now(),
  
  -- Signal Quality Metrics
  sqi_global NUMERIC,
  sqi_per_roi JSONB, -- {forehead: 0.8, cheeks: 0.7, periorbital: 0.6}
  
  -- DOMAIN: rPPG Core (Raw vs Processed)
  raw_vitals JSONB, -- {hr: 125, hrv_rmssd: 167, spo2: 85, rr: 18, perfusion: 0.6}
  processed_vitals JSONB, -- {hr: null, hrv_rmssd: null, spo2: null, rr: 18, perfusion: 0.6}
  vitals_suppression_reason JSONB, -- {hr: "Exceeds resting max 90", spo2: "Kill switch triggered"}
  
  -- DOMAIN: Blood Pressure (Raw vs Processed)
  raw_blood_pressure JSONB, -- {sbp: 152, dbp: 99, map: 117, confidence: 0.65}
  processed_blood_pressure JSONB,
  bp_suppression_reason JSONB,
  
  -- DOMAIN: Respiratory
  raw_respiratory JSONB, -- {rr: 18, confidence: 0.7}
  processed_respiratory JSONB,
  rr_suppression_reason JSONB,
  
  -- DOMAIN: Facial Biomarkers (Raw vs Processed)
  raw_biomarkers JSONB, -- {hemoglobin: 14.2, bilirubin: 0.8, cholesterol: 185}
  processed_biomarkers JSONB,
  biomarkers_suppression_reason JSONB,
  
  -- DOMAIN: Metabolic (Raw vs Processed)
  raw_metabolic JSONB, -- {glucose: 135, hba1c: 6.2, fasting_state: "unknown"}
  processed_metabolic JSONB,
  metabolic_suppression_reason JSONB,
  
  -- DOMAIN: Electrolytes (Raw vs Processed)
  raw_electrolytes JSONB, -- {sodium: 140, potassium: 4.2, chloride: 102, calcium: 9.5, magnesium: 2.0}
  processed_electrolytes JSONB,
  electrolytes_suppression_reason JSONB,
  
  -- DOMAIN: Renal (Raw vs Processed)
  raw_renal JSONB, -- {creatinine: 1.0, urea: 15, egfr: 95, hydration: 52}
  processed_renal JSONB,
  renal_suppression_reason JSONB,
  
  -- DOMAIN: Neuro/Cognitive (Raw vs Processed)
  raw_cognitive JSONB, -- {fatigue: 45, attention: 72, stress: 38, alertness: 68, cognitive_reserve: 75}
  processed_cognitive JSONB,
  cognitive_suppression_reason JSONB,
  
  -- DOMAIN: Circadian (Raw vs Processed)
  raw_circadian JSONB, -- {stability: 65, sleep_debt: 35, chronotype: "intermediate", phase: "ascending"}
  processed_circadian JSONB,
  circadian_suppression_reason JSONB,
  
  -- DOMAIN: Temperature (Raw vs Processed)
  raw_temperature JSONB, -- {core_temp_c: 37.2, skin_temp_c: 35.8, fever_risk: 0.1}
  processed_temperature JSONB,
  temperature_suppression_reason JSONB,
  
  -- DOMAIN: Inflammation (Raw vs Processed)
  raw_inflammation JSONB, -- {crp_estimate: 2.5, inflammation_proxy: 35, sepsis_risk: 0.05}
  processed_inflammation JSONB,
  inflammation_suppression_reason JSONB,
  
  -- Governance Metadata
  governance_rules_applied JSONB, -- List of all rules that fired
  determinism_input_hash TEXT, -- For repeatability verification
  determinism_output_hash TEXT,
  processing_time_ms INTEGER,
  pipeline_version TEXT DEFAULT '2.0.0',
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Indexes for efficient querying
CREATE INDEX idx_pipeline_audit_user_id ON public.vitalfusion_pipeline_audit(user_id);
CREATE INDEX idx_pipeline_audit_session ON public.vitalfusion_pipeline_audit(session_id);
CREATE INDEX idx_pipeline_audit_timestamp ON public.vitalfusion_pipeline_audit(scan_timestamp DESC);
CREATE INDEX idx_pipeline_audit_created ON public.vitalfusion_pipeline_audit(created_at DESC);

-- RLS Policies
ALTER TABLE public.vitalfusion_pipeline_audit ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own audit logs" 
  ON public.vitalfusion_pipeline_audit 
  FOR SELECT 
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own audit logs" 
  ON public.vitalfusion_pipeline_audit 
  FOR INSERT 
  WITH CHECK (auth.uid() = user_id);

-- Comment for documentation
COMMENT ON TABLE public.vitalfusion_pipeline_audit IS 'Audit trail for VitalFusion pipeline comparing raw node outputs vs processed/governed outputs. Supports HIPAA/PDPA compliance and debugging.';