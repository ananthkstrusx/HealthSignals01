-- CRITICAL SECURITY FIXES
-- Fix 1: Remove overly permissive profiles RLS policy and implement secure access
DROP POLICY IF EXISTS "Authenticated users only" ON public.profiles;

-- Create secure profiles policies
CREATE POLICY "Users can view own profile or admins can view all" ON public.profiles
FOR SELECT USING (
  (id = auth.uid()) OR public.is_admin_user()
);

CREATE POLICY "Users can update own profile or admins can update all" ON public.profiles
FOR UPDATE USING (
  (id = auth.uid()) OR public.is_admin_user()
);

CREATE POLICY "Users can only insert their own profile" ON public.profiles
FOR INSERT WITH CHECK (id = auth.uid());

-- Fix 2: Create secure role management functions with proper search_path
CREATE OR REPLACE FUNCTION public.get_user_roles_secure(p_user_id uuid)
RETURNS text[]
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
  SELECT ARRAY(
    SELECT role::text 
    FROM public.user_roles 
    WHERE user_id = p_user_id
  );
$$;

CREATE OR REPLACE FUNCTION public.has_role_secure(p_user_id uuid, p_role user_role)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = p_user_id AND role = p_role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_secure()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = auth.uid() 
    AND role IN ('super_user', 'org_admin')
  );
$$;

-- Fix 3: Secure user_roles table with proper RLS
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can manage all roles" ON public.user_roles;

CREATE POLICY "Users can view their own roles" ON public.user_roles
FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Admins can manage all roles" ON public.user_roles
FOR ALL USING (public.is_admin_user())
WITH CHECK (public.is_admin_user());

-- Fix 4: Create role mutation trigger to prevent non-admin role changes on profiles
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
BEGIN
  -- Allow admins to change any field
  IF public.is_admin_user() THEN
    RETURN NEW;
  END IF;
  
  -- Prevent non-admins from changing sensitive fields
  IF OLD.role IS DISTINCT FROM NEW.role THEN
    RAISE EXCEPTION 'Access denied: Cannot modify role without admin privileges';
  END IF;
  
  IF OLD.organization_id IS DISTINCT FROM NEW.organization_id THEN
    RAISE EXCEPTION 'Access denied: Cannot modify organization without admin privileges';
  END IF;
  
  IF OLD.medical_id IS DISTINCT FROM NEW.medical_id THEN
    RAISE EXCEPTION 'Access denied: Cannot modify medical ID without admin privileges';
  END IF;
  
  RETURN NEW;
END;
$$;

CREATE TRIGGER prevent_role_escalation_trigger
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.prevent_role_escalation();

-- Fix 5: Clean up overly permissive public policies on system tables
-- Remove public access from system/operational tables
DO $$
DECLARE
  tbl_name text;
  system_tables text[] := ARRAY[
    'circadian_pytorch_models',
    'circadian_synthetic_training_data', 
    'sla_tracking',
    'ai_summary_data_sources',
    'biomarker_ml_training_sessions',
    'ecg_ml_training_sessions',
    'pytorch_tables'
  ];
BEGIN
  FOREACH tbl_name IN ARRAY system_tables
  LOOP
    -- Check if table exists before modifying policies
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = tbl_name) THEN
      EXECUTE format('DROP POLICY IF EXISTS "Public access" ON public.%I', tbl_name);
      EXECUTE format('DROP POLICY IF EXISTS "Enable all operations" ON public.%I', tbl_name);
      
      -- Create admin-only policy
      EXECUTE format('CREATE POLICY "Admin only access" ON public.%I 
        FOR ALL USING (public.is_admin_user()) 
        WITH CHECK (public.is_admin_user())', tbl_name);
    END IF;
  END LOOP;
END $$;

-- Fix 6: Update existing SECURITY DEFINER functions to have proper search_path
UPDATE pg_proc 
SET proconfig = array_append(
  COALESCE(proconfig, '{}'), 
  'search_path=public,auth'
)
WHERE prosecdef = true 
  AND pronamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
  AND (proconfig IS NULL OR array_to_string(proconfig, ',') NOT LIKE '%search_path%');

-- Fix 7: Create admin role management RPC
CREATE OR REPLACE FUNCTION public.manage_user_role(
  p_user_id uuid,
  p_role user_role,
  p_action text -- 'add' or 'remove'
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
BEGIN
  -- Only admins can manage roles
  IF NOT public.is_admin_user() THEN
    RAISE EXCEPTION 'Access denied: Admin privileges required';
  END IF;
  
  IF p_action = 'add' THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (p_user_id, p_role)
    ON CONFLICT (user_id, role) DO NOTHING;
    RETURN true;
  ELSIF p_action = 'remove' THEN
    DELETE FROM public.user_roles 
    WHERE user_id = p_user_id AND role = p_role;
    RETURN true;
  ELSE
    RAISE EXCEPTION 'Invalid action: must be "add" or "remove"';
  END IF;
END;
$$;

-- Fix 8: Add security audit logging for critical operations
CREATE OR REPLACE FUNCTION public.log_critical_security_event()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public', 'auth'
AS $$
BEGIN
  -- Log role changes
  IF TG_TABLE_NAME = 'user_roles' THEN
    INSERT INTO public.security_audit_log (
      user_id, action, resource_type, resource_id, details
    ) VALUES (
      auth.uid(),
      TG_OP,
      'user_role_change',
      COALESCE(NEW.user_id, OLD.user_id)::text,
      jsonb_build_object(
        'role', COALESCE(NEW.role, OLD.role),
        'target_user', COALESCE(NEW.user_id, OLD.user_id),
        'timestamp', now()
      )
    );
  END IF;
  
  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER audit_user_roles_changes
  AFTER INSERT OR UPDATE OR DELETE ON public.user_roles
  FOR EACH ROW
  EXECUTE FUNCTION public.log_critical_security_event();