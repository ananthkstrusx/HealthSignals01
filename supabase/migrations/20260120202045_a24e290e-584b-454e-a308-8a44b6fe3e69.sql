-- Ensure health_prescreening has RLS enabled and proper patient access policies
ALTER TABLE IF EXISTS public.health_prescreening ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any to avoid conflicts
DROP POLICY IF EXISTS "Users can view own prescreening" ON public.health_prescreening;
DROP POLICY IF EXISTS "Users can insert own prescreening" ON public.health_prescreening;
DROP POLICY IF EXISTS "Users can update own prescreening" ON public.health_prescreening;
DROP POLICY IF EXISTS "Users can delete own prescreening" ON public.health_prescreening;
DROP POLICY IF EXISTS "Secure patient data access" ON public.health_prescreening;

-- Create policies for patient self-access
CREATE POLICY "Users can view own prescreening" 
ON public.health_prescreening FOR SELECT TO authenticated 
USING (auth.uid() = user_id OR public.can_access_patient_data(user_id));

CREATE POLICY "Users can insert own prescreening" 
ON public.health_prescreening FOR INSERT TO authenticated 
WITH CHECK (auth.uid() = user_id OR public.is_medical_professional());

CREATE POLICY "Users can update own prescreening" 
ON public.health_prescreening FOR UPDATE TO authenticated 
USING (auth.uid() = user_id OR public.can_access_patient_data(user_id));

CREATE POLICY "Users can delete own prescreening" 
ON public.health_prescreening FOR DELETE TO authenticated 
USING (auth.uid() = user_id OR public.can_access_patient_data(user_id));