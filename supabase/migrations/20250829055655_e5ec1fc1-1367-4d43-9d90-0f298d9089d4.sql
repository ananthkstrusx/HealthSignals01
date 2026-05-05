-- Fix RLS policies and create secure functions

-- Create secure function to get user role (preventing infinite recursion)
CREATE OR REPLACE FUNCTION public.get_user_role_secure(p_user_id uuid)
RETURNS user_role
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT role FROM public.profiles WHERE id = p_user_id;
$$;

-- Create secure function to check if user is admin
CREATE OR REPLACE FUNCTION public.is_admin_secure()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() 
    AND role IN ('super_user', 'org_admin')
  );
$$;

-- Create secure function to check medical provider access
CREATE OR REPLACE FUNCTION public.is_medical_provider_secure()
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO 'public'
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles 
    WHERE id = auth.uid() 
    AND role IN ('super_user', 'org_admin', 'physician', 'nurse', 'pa_admin', 'medical_provider')
  );
$$;

-- Add RLS policies for tables missing them
DO $$
BEGIN
  -- Check if user_roles table exists and add RLS if missing
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_roles' AND table_schema = 'public') THEN
    -- Enable RLS if not enabled
    ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
    
    -- Drop existing policies to recreate them securely
    DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
    DROP POLICY IF EXISTS "Admins can manage all roles" ON public.user_roles;
    
    -- Secure policies using functions
    CREATE POLICY "Users can view their own roles" 
    ON public.user_roles FOR SELECT 
    USING (auth.uid() = user_id OR public.is_admin_secure());
    
    CREATE POLICY "Only admins can insert roles" 
    ON public.user_roles FOR INSERT 
    WITH CHECK (public.is_admin_secure());
    
    CREATE POLICY "Only admins can update roles" 
    ON public.user_roles FOR UPDATE 
    USING (public.is_admin_secure());
    
    CREATE POLICY "Only admins can delete roles" 
    ON public.user_roles FOR DELETE 
    USING (public.is_admin_secure());
  END IF;

  -- Secure profiles table policies
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles' AND table_schema = 'public') THEN
    -- Drop and recreate policies to prevent role-based privilege escalation
    DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
    DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
    DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
    
    CREATE POLICY "Users can view their own profile" 
    ON public.profiles FOR SELECT 
    USING (auth.uid() = id);
    
    CREATE POLICY "Medical providers can view profiles" 
    ON public.profiles FOR SELECT 
    USING (public.is_medical_provider_secure());
    
    -- Users can only update non-sensitive fields
    CREATE POLICY "Users can update basic profile info" 
    ON public.profiles FOR UPDATE 
    USING (auth.uid() = id)
    WITH CHECK (
      auth.uid() = id 
      AND OLD.role = NEW.role  -- Prevent role escalation
      AND OLD.organization_id = NEW.organization_id  -- Prevent org switching
    );
    
    -- Only admins can update roles and organization assignments
    CREATE POLICY "Admins can update roles and organizations" 
    ON public.profiles FOR UPDATE 
    USING (public.is_admin_secure());
  END IF;
END $$;