-- SECURITY FIX: Phase 1 - Critical Data Security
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
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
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
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin', 'medical_provider')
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
ALTER TABLE public.subscription_pricing ENABLE ROW LEVEL SECURITY;

-- Only allow admins to view pricing data
CREATE POLICY "Admin access only for pricing"
ON public.subscription_pricing
FOR ALL USING (public.is_admin_or_super_user());

-- Secure cognitive assessment questions
ALTER TABLE public.cognitive_assessment_questions ENABLE ROW LEVEL SECURITY;

-- Only allow access during active assessment sessions or by admins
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

-- Secure laboratory structure
ALTER TABLE public.laboratory_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.laboratory_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.laboratory_tests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Lab categories admin only"
ON public.laboratory_categories
FOR ALL USING (public.is_admin_or_super_user());

CREATE POLICY "Lab groups admin only"
ON public.laboratory_groups
FOR ALL USING (public.is_admin_or_super_user());

CREATE POLICY "Lab tests admin only"
ON public.laboratory_tests
FOR ALL USING (public.is_admin_or_super_user());

-- Secure motivational content strategy
ALTER TABLE public.motivational_content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Motivational content admin access"
ON public.motivational_content
FOR ALL USING (public.is_admin_or_super_user());

-- 4. Create audit log for security events
CREATE TABLE IF NOT EXISTS public.security_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  action TEXT NOT NULL,
  resource_type TEXT NOT NULL,
  resource_id TEXT,
  details JSONB DEFAULT '{}',
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE public.security_audit_log ENABLE ROW LEVEL SECURITY;

-- Only admins can view audit logs
CREATE POLICY "Security audit admin only"
ON public.security_audit_log
FOR ALL USING (public.is_admin_or_super_user());

-- 5. Add security logging function
CREATE OR REPLACE FUNCTION public.log_security_event(
  p_action TEXT,
  p_resource_type TEXT,
  p_resource_id TEXT DEFAULT NULL,
  p_details JSONB DEFAULT '{}'
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
BEGIN
  INSERT INTO public.security_audit_log (
    user_id, action, resource_type, resource_id, details
  ) VALUES (
    auth.uid(), p_action, p_resource_type, p_resource_id, p_details
  );
END;
$$;