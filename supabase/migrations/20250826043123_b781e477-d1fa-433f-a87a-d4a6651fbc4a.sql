-- 1. Create user_roles table for proper RBAC (enum already exists)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role user_role NOT NULL,
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  assigned_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE(user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 2. Create security definer functions to prevent RLS recursion
CREATE OR REPLACE FUNCTION public.has_role(p_user_id UUID, p_role user_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE user_id = p_user_id AND role = p_role
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin_user(p_user_id UUID)
RETURNS BOOLEAN  
LANGUAGE SQL
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = p_user_id 
    AND role IN ('super_user', 'org_admin')
  );
$$;

CREATE OR REPLACE FUNCTION public.get_user_roles(p_user_id UUID)
RETURNS user_role[]
LANGUAGE SQL
STABLE SECURITY DEFINER  
SET search_path TO 'public'
AS $$
  SELECT ARRAY_AGG(role) FROM public.user_roles WHERE user_id = p_user_id;
$$;

-- 3. Migrate existing profile roles to user_roles table
INSERT INTO public.user_roles (user_id, role, assigned_by)
SELECT 
  id,
  role::user_role,
  id -- self-assigned for migration
FROM public.profiles 
WHERE role IS NOT NULL
ON CONFLICT (user_id, role) DO NOTHING;

-- 4. Create RLS policies for user_roles
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;

CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
USING (user_id = auth.uid());

CREATE POLICY "Admins can view all roles"  
ON public.user_roles FOR SELECT
USING (public.is_admin_user(auth.uid()));

CREATE POLICY "Admins can manage roles"
ON public.user_roles FOR ALL
USING (public.is_admin_user(auth.uid()));

-- 5. Update profiles RLS to prevent role manipulation
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update non-sensitive profile fields" ON public.profiles;
DROP POLICY IF EXISTS "Admins can update all profile fields" ON public.profiles;

CREATE POLICY "Users can view profiles"
ON public.profiles FOR SELECT  
USING (
  id = auth.uid() OR 
  public.is_admin_user(auth.uid())
);

CREATE POLICY "Users can update non-sensitive profile fields"
ON public.profiles FOR UPDATE
USING (id = auth.uid())
WITH CHECK (
  id = auth.uid() AND
  -- Prevent users from changing sensitive fields
  (OLD.role IS NOT DISTINCT FROM NEW.role) AND
  (OLD.organization_id IS NOT DISTINCT FROM NEW.organization_id)
);

CREATE POLICY "Admins can update all profile fields"
ON public.profiles FOR UPDATE  
USING (public.is_admin_user(auth.uid()));

-- 6. Fix search_path for existing security definer functions
CREATE OR REPLACE FUNCTION public.is_admin_or_super_user()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT public.is_admin_user(auth.uid());
$$;

CREATE OR REPLACE FUNCTION public.is_medical_staff()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = auth.uid()
    AND role IN ('super_user', 'org_admin', 'physician', 'nurse', 'pa_admin', 'medical_provider')
  );
$$;