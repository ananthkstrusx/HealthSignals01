-- SECURITY FIX: Add missing admin check function and harden existing functions (corrected)

-- Add is_admin_or_super_user function if it doesn't exist
CREATE OR REPLACE FUNCTION public.is_admin_or_super_user()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  );
$$;

-- Add is_medical_staff function with valid roles only
CREATE OR REPLACE FUNCTION public.is_medical_staff()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() 
    AND role IN ('super_user', 'org_admin', 'physician', 'nurse', 'pa_admin')
  );
$$;

-- SECURITY: Harden create_comprehensive_trial_user with proper authorization
CREATE OR REPLACE FUNCTION public.create_comprehensive_trial_user(
  p_user_id uuid, 
  p_trial_duration_days integer DEFAULT 30, 
  p_auto_extend boolean DEFAULT false, 
  p_max_extensions integer DEFAULT 3, 
  p_notes text DEFAULT NULL::text
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
DECLARE
  ai_permissions jsonb;
  trial_end_date timestamp with time zone;
  allowed_modules_array text[];
  allowed_tabs_array text[];
BEGIN
  -- SECURITY: Authorization check - only admins can create trial users
  IF NOT public.is_admin_or_super_user() THEN
    RAISE EXCEPTION 'Access denied: admin privileges required';
  END IF;

  -- Get comprehensive AI permissions
  SELECT get_ai_service_permissions() INTO ai_permissions;
  
  trial_end_date := now() + (p_trial_duration_days || ' days')::interval;
  
  -- Convert JSONB arrays to text arrays for trial_patient_settings
  SELECT ARRAY(SELECT jsonb_array_elements_text(ai_permissions->'modules')) INTO allowed_modules_array;
  SELECT ARRAY(SELECT jsonb_array_elements_text(ai_permissions->'tabs')) INTO allowed_tabs_array;
  
  -- Create or update trial patient settings (text[] columns)
  INSERT INTO public.trial_patient_settings (
    user_id,
    trial_duration_days,
    allowed_modules,
    allowed_tabs,
    trial_start_date,
    trial_end_date,
    auto_extend,
    max_extensions,
    notes,
    created_by
  ) VALUES (
    p_user_id,
    p_trial_duration_days,
    allowed_modules_array,
    allowed_tabs_array,
    now(),
    trial_end_date,
    p_auto_extend,
    p_max_extensions,
    p_notes,
    auth.uid()
  )
  ON CONFLICT (user_id) DO UPDATE SET
    trial_duration_days = EXCLUDED.trial_duration_days,
    allowed_modules = allowed_modules_array,
    allowed_tabs = allowed_tabs_array,
    trial_start_date = now(),
    trial_end_date = trial_end_date,
    auto_extend = EXCLUDED.auto_extend,
    max_extensions = EXCLUDED.max_extensions,
    notes = EXCLUDED.notes,
    updated_at = now();
  
  -- Create or update trial user permissions (jsonb columns)
  INSERT INTO public.trial_user_permissions (
    user_id,
    allowed_modules,
    allowed_tabs,
    expires_at,
    trial_end_date,
    excluded_roles
  ) VALUES (
    p_user_id,
    ai_permissions->'modules',
    ai_permissions->'tabs',
    trial_end_date,
    trial_end_date,
    '["super_user", "org_admin"]'::jsonb
  )
  ON CONFLICT (user_id) DO UPDATE SET
    allowed_modules = ai_permissions->'modules',
    allowed_tabs = ai_permissions->'tabs',
    expires_at = trial_end_date,
    trial_end_date = trial_end_date,
    excluded_roles = '["super_user", "org_admin"]'::jsonb,
    updated_at = now();
  
  -- Update user role to trial_user
  UPDATE public.profiles 
  SET role = 'trial_user', updated_at = now()
  WHERE id = p_user_id;
  
  RETURN true;
EXCEPTION
  WHEN OTHERS THEN
    RAISE NOTICE 'Error in create_comprehensive_trial_user: %', SQLERRM;
    RETURN false;
END;
$$;