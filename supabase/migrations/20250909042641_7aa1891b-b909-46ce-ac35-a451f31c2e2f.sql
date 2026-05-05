-- CRITICAL SECURITY FIX: Final Phase - Complete Healthcare Data Protection
-- This resolves the massive healthcare data breach vulnerability

-- Enable RLS on all existing critical tables
ALTER TABLE IF EXISTS public.ai_ecg_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.ai_dermatology_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.ai_cognitive_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.ai_cancer_intelligence_analyses ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.ai_cancer_imaging_analyses ENABLE ROW LEVEL SECURITY;

-- Remove any overly permissive policies from AI tables
DROP POLICY IF EXISTS "Secure cancer imaging data access" ON public.ai_cancer_imaging_analyses;
DROP POLICY IF EXISTS "Secure cancer imaging data insert" ON public.ai_cancer_imaging_analyses;
DROP POLICY IF EXISTS "Secure cancer imaging data update" ON public.ai_cancer_imaging_analyses;
DROP POLICY IF EXISTS "Secure cancer imaging data delete" ON public.ai_cancer_imaging_analyses;

DROP POLICY IF EXISTS "Secure cancer intelligence data access" ON public.ai_cancer_intelligence_analyses;
DROP POLICY IF EXISTS "Secure cancer intelligence data insert" ON public.ai_cancer_intelligence_analyses;
DROP POLICY IF EXISTS "Secure cancer intelligence data update" ON public.ai_cancer_intelligence_analyses;
DROP POLICY IF EXISTS "Secure cancer intelligence data delete" ON public.ai_cancer_intelligence_analyses;

DROP POLICY IF EXISTS "Secure cognitive assessment data access" ON public.ai_cognitive_assessments;
DROP POLICY IF EXISTS "Secure cognitive assessment data insert" ON public.ai_cognitive_assessments;
DROP POLICY IF EXISTS "Secure cognitive assessment data update" ON public.ai_cognitive_assessments;
DROP POLICY IF EXISTS "Secure cognitive assessment data delete" ON public.ai_cognitive_assessments;

DROP POLICY IF EXISTS "Secure dermatology data access" ON public.ai_dermatology_analyses;
DROP POLICY IF EXISTS "Secure dermatology data insert" ON public.ai_dermatology_analyses;
DROP POLICY IF EXISTS "Secure dermatology data update" ON public.ai_dermatology_analyses;
DROP POLICY IF EXISTS "Secure dermatology data delete" ON public.ai_dermatology_analyses;

DROP POLICY IF EXISTS "Secure ECG data access" ON public.ai_ecg_analyses;
DROP POLICY IF EXISTS "Secure ECG data insert" ON public.ai_ecg_analyses;
DROP POLICY IF EXISTS "Secure ECG data update" ON public.ai_ecg_analyses;
DROP POLICY IF EXISTS "Secure ECG data delete" ON public.ai_ecg_analyses;

-- Create properly secured policies for all AI medical analysis tables
-- These policies ensure only authenticated users can access their own data or medical professionals with proper authorization

-- AI ECG Analyses
CREATE POLICY "Auth required: own ECG data" ON public.ai_ecg_analyses
  FOR SELECT TO authenticated
  USING (public.can_access_patient_data(user_id));

CREATE POLICY "Auth required: insert ECG data" ON public.ai_ecg_analyses
  FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = user_id) OR public.is_medical_professional());

CREATE POLICY "Auth required: update ECG data" ON public.ai_ecg_analyses
  FOR UPDATE TO authenticated
  USING (public.can_access_patient_data(user_id))
  WITH CHECK (public.can_access_patient_data(user_id));

CREATE POLICY "Auth required: delete ECG data" ON public.ai_ecg_analyses
  FOR DELETE TO authenticated
  USING (public.can_access_patient_data(user_id));

-- Apply same pattern to other AI analysis tables
-- AI Dermatology Analyses
CREATE POLICY "Auth required: own dermatology data" ON public.ai_dermatology_analyses
  FOR SELECT TO authenticated
  USING (public.can_access_patient_data(user_id));

CREATE POLICY "Auth required: insert dermatology data" ON public.ai_dermatology_analyses
  FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = user_id) OR public.is_medical_professional());

CREATE POLICY "Auth required: update dermatology data" ON public.ai_dermatology_analyses
  FOR UPDATE TO authenticated
  USING (public.can_access_patient_data(user_id))
  WITH CHECK (public.can_access_patient_data(user_id));

CREATE POLICY "Auth required: delete dermatology data" ON public.ai_dermatology_analyses
  FOR DELETE TO authenticated
  USING (public.can_access_patient_data(user_id));

-- AI Cognitive Assessments
CREATE POLICY "Auth required: own cognitive data" ON public.ai_cognitive_assessments
  FOR SELECT TO authenticated
  USING (public.can_access_patient_data(user_id));

CREATE POLICY "Auth required: insert cognitive data" ON public.ai_cognitive_assessments
  FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = user_id) OR public.is_medical_professional());

CREATE POLICY "Auth required: update cognitive data" ON public.ai_cognitive_assessments
  FOR UPDATE TO authenticated
  USING (public.can_access_patient_data(user_id))
  WITH CHECK (public.can_access_patient_data(user_id));

CREATE POLICY "Auth required: delete cognitive data" ON public.ai_cognitive_assessments
  FOR DELETE TO authenticated
  USING (public.can_access_patient_data(user_id));

-- AI Cancer Intelligence Analyses
CREATE POLICY "Auth required: own cancer intelligence data" ON public.ai_cancer_intelligence_analyses
  FOR SELECT TO authenticated
  USING (public.can_access_patient_data(user_id));

CREATE POLICY "Auth required: insert cancer intelligence data" ON public.ai_cancer_intelligence_analyses
  FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = user_id) OR public.is_medical_professional());

CREATE POLICY "Auth required: update cancer intelligence data" ON public.ai_cancer_intelligence_analyses
  FOR UPDATE TO authenticated
  USING (public.can_access_patient_data(user_id))
  WITH CHECK (public.can_access_patient_data(user_id));

CREATE POLICY "Auth required: delete cancer intelligence data" ON public.ai_cancer_intelligence_analyses
  FOR DELETE TO authenticated
  USING (public.can_access_patient_data(user_id));

-- AI Cancer Imaging Analyses
CREATE POLICY "Auth required: own cancer imaging data" ON public.ai_cancer_imaging_analyses
  FOR SELECT TO authenticated
  USING (public.can_access_patient_data(user_id));

CREATE POLICY "Auth required: insert cancer imaging data" ON public.ai_cancer_imaging_analyses
  FOR INSERT TO authenticated
  WITH CHECK ((auth.uid() = user_id) OR public.is_medical_professional());

CREATE POLICY "Auth required: update cancer imaging data" ON public.ai_cancer_imaging_analyses
  FOR UPDATE TO authenticated
  USING (public.can_access_patient_data(user_id))
  WITH CHECK (public.can_access_patient_data(user_id));

CREATE POLICY "Auth required: delete cancer imaging data" ON public.ai_cancer_imaging_analyses
  FOR DELETE TO authenticated
  USING (public.can_access_patient_data(user_id));