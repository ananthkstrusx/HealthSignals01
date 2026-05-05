-- SECURITY FIX: Address critical RLS policy vulnerabilities

-- 1. Fix overly permissive agentic_ecg_results policies
DROP POLICY IF EXISTS "System can create agentic results" ON public.agentic_ecg_results;
DROP POLICY IF EXISTS "System can update agentic results" ON public.agentic_ecg_results;

CREATE POLICY "Users can create their own agentic ECG results"
ON public.agentic_ecg_results
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own agentic ECG results"
ON public.agentic_ecg_results
FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- 2. Fix overly permissive agentic_workflow_steps policies
DROP POLICY IF EXISTS "System can insert workflow steps" ON public.agentic_workflow_steps;
DROP POLICY IF EXISTS "System can update workflow steps" ON public.agentic_workflow_steps;

CREATE POLICY "Users can create workflow steps for their workflows"
ON public.agentic_workflow_steps
FOR INSERT
TO authenticated
WITH CHECK (EXISTS (
  SELECT 1 FROM public.agentic_ai_workflows
  WHERE id = agentic_workflow_steps.workflow_id 
  AND user_id = auth.uid()
));

CREATE POLICY "Users can update workflow steps for their workflows"
ON public.agentic_workflow_steps
FOR UPDATE
TO authenticated
USING (EXISTS (
  SELECT 1 FROM public.agentic_ai_workflows
  WHERE id = agentic_workflow_steps.workflow_id 
  AND user_id = auth.uid()
));

-- 3. Fix user_roles table RLS to prevent privilege escalation
-- First, create secure functions to prevent infinite recursion
CREATE OR REPLACE FUNCTION public.is_admin_secure()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_medical_provider_secure()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() AND role IN ('super_user', 'org_admin', 'physician', 'nurse', 'pa_admin')
  );
$$;

-- Drop existing problematic policies on user_roles
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can insert their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can update their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can delete their own roles" ON public.user_roles;

-- Create secure policies for user_roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles
FOR SELECT
TO authenticated
USING (user_id = auth.uid());

CREATE POLICY "Only admins can manage user roles"
ON public.user_roles
FOR ALL
TO authenticated
USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

-- 4. Secure profiles table - prevent role manipulation
-- Drop any existing policies that might allow role changes
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;

CREATE POLICY "Users can view their own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (id = auth.uid());

CREATE POLICY "Users can update their own profile (non-role fields)"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (
  id = auth.uid() AND 
  -- Prevent role changes by non-admins
  (role IS NULL OR role = (SELECT p.role FROM public.profiles p WHERE p.id = auth.uid()) OR public.is_admin_secure())
);

CREATE POLICY "Only admins can change user roles"
ON public.profiles
FOR UPDATE
TO authenticated
USING (public.is_admin_secure() AND id != auth.uid())
WITH CHECK (public.is_admin_secure());

CREATE POLICY "Admins can view all profiles"
ON public.profiles
FOR SELECT
TO authenticated
USING (public.is_admin_secure());

-- 5. Add audit logging for sensitive operations
CREATE TABLE IF NOT EXISTS public.security_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id),
  action text NOT NULL,
  resource_type text NOT NULL,
  resource_id text,
  details jsonb DEFAULT '{}',
  ip_address inet,
  user_agent text,
  created_at timestamp with time zone DEFAULT now()
);

ALTER TABLE public.security_audit_log ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Only admins can view audit logs"
ON public.security_audit_log
FOR SELECT
TO authenticated
USING (public.is_admin_secure());

-- Create function to log security events
CREATE OR REPLACE FUNCTION public.log_security_event(
  p_action text,
  p_resource_type text,
  p_resource_id text DEFAULT NULL,
  p_details jsonb DEFAULT '{}'
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  INSERT INTO public.security_audit_log (
    user_id, action, resource_type, resource_id, details
  ) VALUES (
    auth.uid(), p_action, p_resource_type, p_resource_id, p_details
  );
END;
$$;

-- 6. Fix search_path vulnerabilities in existing functions
-- Update critical functions to include proper search_path
CREATE OR REPLACE FUNCTION public.get_user_role_secure(p_user_id uuid)
RETURNS user_role
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT role FROM public.profiles WHERE id = p_user_id;
$$;

CREATE OR REPLACE FUNCTION public.email_exists_secure(p_email text)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles WHERE contact_email = p_email
  );
$$;

-- 7. Create function to validate permissions securely
CREATE OR REPLACE FUNCTION public.has_role(p_user_id uuid, p_role user_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = p_user_id AND role = p_role
  );
$$;