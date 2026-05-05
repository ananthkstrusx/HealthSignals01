-- CRITICAL SECURITY FIX: Healthcare Data Breach Prevention (Phase 1)
-- This migration secures publicly accessible healthcare tables with proper RLS policies

-- Step 1: Create essential security helper functions
CREATE OR REPLACE FUNCTION public.can_access_patient_data(patient_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
BEGIN
  -- Must be authenticated
  IF auth.uid() IS NULL THEN
    RETURN FALSE;
  END IF;
  
  -- Users can access their own data
  IF auth.uid() = patient_user_id THEN
    RETURN TRUE;
  END IF;
  
  -- Admin and super users can access all data
  IF public.is_admin_or_super_user() THEN
    RETURN TRUE;
  END IF;
  
  -- Medical professionals can access data for patients in their organization
  IF public.is_medical_professional() THEN
    RETURN EXISTS (
      SELECT 1 FROM public.profiles p1, public.profiles p2
      WHERE p1.id = auth.uid() 
      AND p2.id = patient_user_id
      AND p1.organization_id = p2.organization_id
      AND p1.organization_id IS NOT NULL
    );
  END IF;
  
  RETURN FALSE;
END;
$$;

CREATE OR REPLACE FUNCTION public.is_medical_professional()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid() 
    AND role IN ('physician', 'nurse', 'pa_admin', 'org_admin', 'super_user')
  );
END;
$$;

-- Step 2: Secure profiles table (CRITICAL VULNERABILITY)
-- Remove overly permissive policies that allow any authenticated user full access
DROP POLICY IF EXISTS "Users can view and update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Anyone can view profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;

-- Create secure, restricted access policies
CREATE POLICY "Users can view their own profile" ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Admins can view all profiles" ON public.profiles
  FOR SELECT TO authenticated
  USING (public.is_admin_or_super_user());

CREATE POLICY "Users can update their own profile (restricted)" ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Admins can update any profile" ON public.profiles
  FOR UPDATE TO authenticated
  USING (public.is_admin_or_super_user())
  WITH CHECK (public.is_admin_or_super_user());