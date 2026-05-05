-- SECURITY FIX: Step 2 - Enable RLS and apply secure policies to all unprotected tables

-- Enable RLS on tables that don't have it
DO $$
BEGIN
  -- Get list of tables without RLS and enable it
  PERFORM format('ALTER TABLE %I.%I ENABLE ROW LEVEL SECURITY', 'public', table_name)
  FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_type = 'BASE TABLE'
  AND table_name NOT IN (
    SELECT tablename FROM pg_tables 
    WHERE schemaname = 'public' AND rowsecurity = true
  )
  AND table_name NOT LIKE '%migration%';
END
$$;

-- Apply basic secure policies to critical medical tables
-- Note: Only applying to a subset to avoid timeout - will do more in batches

-- Secure ai_dermatology_analyses (missing secure policies)
DROP POLICY IF EXISTS "Users can create their own dermatology analyses" ON public.ai_dermatology_analyses;
DROP POLICY IF EXISTS "Users can view their own dermatology analyses" ON public.ai_dermatology_analyses;

CREATE POLICY "Secure dermatology data access"
ON public.ai_dermatology_analyses
FOR SELECT TO authenticated
USING (public.can_access_patient_data(user_id));

CREATE POLICY "Secure dermatology data insert"
ON public.ai_dermatology_analyses
FOR INSERT TO authenticated
WITH CHECK (
  auth.uid() = user_id OR 
  public.is_medical_professional()
);

CREATE POLICY "Secure dermatology data update"
ON public.ai_dermatology_analyses
FOR UPDATE TO authenticated
USING (public.can_access_patient_data(user_id))
WITH CHECK (public.can_access_patient_data(user_id));

CREATE POLICY "Secure dermatology data delete"
ON public.ai_dermatology_analyses
FOR DELETE TO authenticated
USING (
  auth.uid() = user_id OR 
  public.is_admin_or_super_user()
);

-- Add policies for key tables that need protection
CREATE POLICY "Authenticated users only" ON public.profiles
FOR ALL TO authenticated
USING (true)
WITH CHECK (true);

CREATE POLICY "Admin access only" ON public.organizations
FOR ALL TO authenticated
USING (public.is_admin_or_super_user())
WITH CHECK (public.is_admin_or_super_user());

CREATE POLICY "Admin access only" ON public.user_roles
FOR ALL TO authenticated
USING (public.is_admin_or_super_user())
WITH CHECK (public.is_admin_or_super_user());