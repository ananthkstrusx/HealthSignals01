-- Enhanced Senior Enrollment Schema

-- Add care plan and additional fields to senior_consent_management
ALTER TABLE public.senior_consent_management
  ADD COLUMN IF NOT EXISTS date_of_birth DATE,
  ADD COLUMN IF NOT EXISTS gender VARCHAR(20),
  ADD COLUMN IF NOT EXISTS address TEXT,
  ADD COLUMN IF NOT EXISTS care_plan_type VARCHAR(50) DEFAULT 'preventive' CHECK (care_plan_type IN ('preventive', 'chronic', 'transitional')),
  ADD COLUMN IF NOT EXISTS assigned_doctor_id UUID REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS emergency_contact_name VARCHAR(255),
  ADD COLUMN IF NOT EXISTS emergency_contact_phone VARCHAR(50),
  ADD COLUMN IF NOT EXISTS medical_conditions TEXT,
  ADD COLUMN IF NOT EXISTS medications TEXT;

-- Create active_seniors view for care team
CREATE OR REPLACE VIEW public.active_seniors AS
SELECT 
  scm.id,
  scm.senior_id,
  scm.senior_name,
  scm.senior_contact_email,
  scm.senior_contact_phone,
  scm.date_of_birth,
  scm.gender,
  scm.address,
  scm.care_plan_type,
  scm.caregiver_id,
  scm.assigned_doctor_id,
  scm.consent_status,
  scm.created_at,
  scm.updated_at,
  p.first_name as doctor_first_name,
  p.last_name as doctor_last_name
FROM public.senior_consent_management scm
LEFT JOIN public.profiles p ON scm.assigned_doctor_id = p.id
WHERE scm.consent_status = 'approved';

-- Create pending_consents view
CREATE OR REPLACE VIEW public.pending_consents AS
SELECT 
  scm.id,
  scm.senior_name,
  scm.senior_contact_email,
  scm.senior_contact_phone,
  scm.consent_channel,
  scm.caregiver_id,
  scm.created_at,
  scm.notes,
  p.first_name as requester_first_name,
  p.last_name as requester_last_name
FROM public.senior_consent_management scm
LEFT JOIN public.profiles p ON scm.caregiver_id = p.id
WHERE scm.consent_status = 'pending';

-- Grant access to views
GRANT SELECT ON public.active_seniors TO authenticated;
GRANT SELECT ON public.pending_consents TO authenticated;