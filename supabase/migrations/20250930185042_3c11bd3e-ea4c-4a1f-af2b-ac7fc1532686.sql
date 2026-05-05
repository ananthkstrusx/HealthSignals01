-- SECURITY FIX Phase 1: Consolidate RLS policies for ai_biomarker_readings only
-- This fixes the critical PII exposure issue

-- Remove ALL existing policies on ai_biomarker_readings
DROP POLICY IF EXISTS "Users can insert their own readings" ON public.ai_biomarker_readings;
DROP POLICY IF EXISTS "Users can update their own readings" ON public.ai_biomarker_readings;
DROP POLICY IF EXISTS "Users can view their own readings" ON public.ai_biomarker_readings;
DROP POLICY IF EXISTS "Patients can only insert their own biomarker readings" ON public.ai_biomarker_readings;
DROP POLICY IF EXISTS "Patients can only update their own biomarker readings" ON public.ai_biomarker_readings;
DROP POLICY IF EXISTS "Patients can only view their own biomarker readings" ON public.ai_biomarker_readings;
DROP POLICY IF EXISTS "Patients can CRUD their own neuropsychiatric readings" ON public.ai_biomarker_readings;
DROP POLICY IF EXISTS "Medical team can access with valid consent" ON public.ai_biomarker_readings;

-- Create consolidated secure policy for patients (single policy for all operations)
CREATE POLICY "Patients manage their own biomarker data"
ON public.ai_biomarker_readings
FOR ALL
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Create policy for medical team with proper consent validation
CREATE POLICY "Medical team SELECT with consent"
ON public.ai_biomarker_readings
FOR SELECT
TO authenticated
USING (
  auth.uid() = user_id OR 
  EXISTS (
    SELECT 1 FROM public.patient_consents pc
    WHERE pc.patient_id = ai_biomarker_readings.user_id
    AND pc.granted_to_user_id = auth.uid()
    AND pc.status = 'active'
    AND (pc.valid_until IS NULL OR pc.valid_until > now())
    AND (pc.scope = 'full' OR (pc.custom_scope->>'biomarkers')::boolean = true)
  )
);