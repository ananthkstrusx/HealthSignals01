-- Add missing fields to medical_teams table for comprehensive team member profiles
ALTER TABLE public.medical_teams
ADD COLUMN IF NOT EXISTS gender VARCHAR(50),
ADD COLUMN IF NOT EXISTS street_address TEXT,
ADD COLUMN IF NOT EXISTS postal_code VARCHAR(20),
ADD COLUMN IF NOT EXISTS apartment_unit VARCHAR(50);

-- Create patient_medical_team_consents table for explicit data sharing consent
CREATE TABLE IF NOT EXISTS public.patient_medical_team_consents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  medical_team_member_id UUID NOT NULL REFERENCES public.medical_teams(id) ON DELETE CASCADE,
  consent_granted BOOLEAN NOT NULL DEFAULT false,
  consent_date TIMESTAMP WITH TIME ZONE,
  revoked_date TIMESTAMP WITH TIME ZONE,
  consent_type TEXT NOT NULL DEFAULT 'full_access', -- full_access, limited_access, emergency_only
  data_categories TEXT[] DEFAULT ARRAY['health_data', 'appointments', 'prescriptions', 'test_results']::TEXT[],
  notes TEXT,
  expires_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(patient_id, medical_team_member_id)
);

-- Enable RLS on patient_medical_team_consents
ALTER TABLE public.patient_medical_team_consents ENABLE ROW LEVEL SECURITY;

-- Policy: Patients can view and manage their own consents
CREATE POLICY "Patients can view their own consents"
ON public.patient_medical_team_consents
FOR SELECT
USING (auth.uid() = patient_id);

CREATE POLICY "Patients can create their own consents"
ON public.patient_medical_team_consents
FOR INSERT
WITH CHECK (auth.uid() = patient_id);

CREATE POLICY "Patients can update their own consents"
ON public.patient_medical_team_consents
FOR UPDATE
USING (auth.uid() = patient_id);

CREATE POLICY "Patients can delete their own consents"
ON public.patient_medical_team_consents
FOR DELETE
USING (auth.uid() = patient_id);

-- Policy: Medical staff and admins can view consents for their organization
CREATE POLICY "Medical staff can view consents"
ON public.patient_medical_team_consents
FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM public.profiles p
    WHERE p.id = auth.uid()
    AND p.role IN ('physician', 'nurse', 'pa_admin', 'org_admin', 'super_user')
  )
);

-- Create index for performance
CREATE INDEX IF NOT EXISTS idx_patient_medical_team_consents_patient_id 
ON public.patient_medical_team_consents(patient_id);

CREATE INDEX IF NOT EXISTS idx_patient_medical_team_consents_member_id 
ON public.patient_medical_team_consents(medical_team_member_id);

-- Add trigger for updated_at
CREATE OR REPLACE FUNCTION update_patient_medical_team_consents_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_patient_medical_team_consents_updated_at
BEFORE UPDATE ON public.patient_medical_team_consents
FOR EACH ROW
EXECUTE FUNCTION update_patient_medical_team_consents_updated_at();