-- Security hardening: Add RLS policies for sensitive tables

-- Ensure RLS is enabled on critical tables
ALTER TABLE suicide_risk_assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE risk_alert_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE medical_teams ENABLE ROW LEVEL SECURITY;
ALTER TABLE disease_progression_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE encounter_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE clinical_notes ENABLE ROW LEVEL SECURITY;

-- Update existing security definer functions to have fixed search_path
CREATE OR REPLACE FUNCTION public.is_admin_secure()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() 
    AND role IN ('super_user', 'org_admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_medical_provider_secure()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() 
    AND role IN ('super_user', 'org_admin', 'physician', 'nurse', 'pa_admin')
  );
$$;

-- RLS policies for suicide_risk_assessments
DROP POLICY IF EXISTS "Users can manage their own risk assessments" ON suicide_risk_assessments;
CREATE POLICY "Users can manage their own risk assessments" 
ON suicide_risk_assessments FOR ALL 
USING (auth.uid() = user_id) 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Medical providers can view risk assessments" 
ON suicide_risk_assessments FOR SELECT 
USING (public.is_medical_provider_secure());

-- RLS policies for risk_alert_notifications
DROP POLICY IF EXISTS "Users can view their own notifications" ON risk_alert_notifications;
CREATE POLICY "Users can view their own notifications" 
ON risk_alert_notifications FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Medical providers can manage all notifications" 
ON risk_alert_notifications FOR ALL 
USING (public.is_medical_provider_secure()) 
WITH CHECK (public.is_medical_provider_secure());

-- RLS policies for medical_teams
DROP POLICY IF EXISTS "Users can view their medical team" ON medical_teams;
CREATE POLICY "Users can view their medical team" 
ON medical_teams FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Medical providers can manage teams" 
ON medical_teams FOR ALL 
USING (public.is_medical_provider_secure()) 
WITH CHECK (public.is_medical_provider_secure());

-- RLS policies for disease_progression_settings
DROP POLICY IF EXISTS "Users can manage their progression settings" ON disease_progression_settings;
CREATE POLICY "Users can manage their progression settings" 
ON disease_progression_settings FOR ALL 
USING (auth.uid() = user_id) 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Medical providers can view all settings" 
ON disease_progression_settings FOR SELECT 
USING (public.is_medical_provider_secure());

-- RLS policies for encounter_history
DROP POLICY IF EXISTS "Users can view their encounter history" ON encounter_history;
CREATE POLICY "Users can view their encounter history" 
ON encounter_history FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Medical providers can view all encounters" 
ON encounter_history FOR SELECT 
USING (public.is_medical_provider_secure());

-- RLS policies for clinical_notes
DROP POLICY IF EXISTS "Users can view their clinical notes" ON clinical_notes;
CREATE POLICY "Users can view their clinical notes" 
ON clinical_notes FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Medical providers can manage all notes" 
ON clinical_notes FOR ALL 
USING (public.is_medical_provider_secure()) 
WITH CHECK (public.is_medical_provider_secure());

-- Create secure function for user ID validation
CREATE OR REPLACE FUNCTION public.validate_user_access(target_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public'
AS $$
  SELECT auth.uid() = target_user_id OR public.is_medical_provider_secure();
$$;