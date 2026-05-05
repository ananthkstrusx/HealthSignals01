-- SECURITY FIX: Phase 1 - Critical Data Security (Fixed)
-- Fix mutable search_path in security definer functions

-- 1. Fix all SECURITY DEFINER functions to have immutable search_path
CREATE OR REPLACE FUNCTION public.is_admin_or_super_user()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin', 'superuser')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_medical_staff()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin', 'physician', 'nurse', 'pa_admin')
  );
$$;

-- 2. Create secure role validation functions
CREATE OR REPLACE FUNCTION public.get_user_roles_secure(p_user_id UUID)
RETURNS TABLE(role user_role) 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
BEGIN
  -- Security check: users can only get their own roles or admins can get any
  IF auth.uid() != p_user_id AND NOT public.is_admin_or_super_user() THEN
    RAISE EXCEPTION 'Access denied: insufficient permissions';
  END IF;
  
  RETURN QUERY
  SELECT ur.role
  FROM public.user_roles ur
  WHERE ur.user_id = p_user_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.has_role_secure(p_user_id UUID, p_role user_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = p_user_id AND role = p_role
  );
$$;

-- 3. Secure business-sensitive tables with proper RLS
-- Only enable RLS if not already enabled
DO $$
BEGIN
  -- Subscription pricing
  IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'subscription_pricing' AND rowsecurity = true) THEN
    ALTER TABLE public.subscription_pricing ENABLE ROW LEVEL SECURITY;
    
    CREATE POLICY "Admin access only for pricing"
    ON public.subscription_pricing
    FOR ALL USING (public.is_admin_or_super_user());
  END IF;

  -- Cognitive assessment questions
  IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'cognitive_assessment_questions' AND rowsecurity = true) THEN
    ALTER TABLE public.cognitive_assessment_questions ENABLE ROW LEVEL SECURITY;
    
    CREATE POLICY "Cognitive questions restricted access"
    ON public.cognitive_assessment_questions
    FOR SELECT USING (
      public.is_admin_or_super_user() OR
      EXISTS (
        SELECT 1 FROM public.user_assessment_sessions 
        WHERE user_id = auth.uid() 
        AND status = 'active' 
        AND created_at > now() - interval '2 hours'
      )
    );
  END IF;

  -- Laboratory structure
  IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'laboratory_categories' AND rowsecurity = true) THEN
    ALTER TABLE public.laboratory_categories ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Lab categories admin only" ON public.laboratory_categories FOR ALL USING (public.is_admin_or_super_user());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'laboratory_groups' AND rowsecurity = true) THEN
    ALTER TABLE public.laboratory_groups ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Lab groups admin only" ON public.laboratory_groups FOR ALL USING (public.is_admin_or_super_user());
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'laboratory_tests' AND rowsecurity = true) THEN
    ALTER TABLE public.laboratory_tests ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Lab tests admin only" ON public.laboratory_tests FOR ALL USING (public.is_admin_or_super_user());
  END IF;

  -- Motivational content
  IF NOT EXISTS (SELECT 1 FROM pg_tables WHERE tablename = 'motivational_content' AND rowsecurity = true) THEN
    ALTER TABLE public.motivational_content ENABLE ROW LEVEL SECURITY;
    CREATE POLICY "Motivational content admin access" ON public.motivational_content FOR ALL USING (public.is_admin_or_super_user());
  END IF;
END $$;