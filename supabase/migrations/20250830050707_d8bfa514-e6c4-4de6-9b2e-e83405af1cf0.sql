-- SECURITY FIX: Complete RLS policies and table security
-- Continue from previous migration

-- 4. Remove recursive RLS policies on user_roles and replace with secure ones
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Users can manage own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admin users can manage all roles" ON public.user_roles;

-- New secure RLS policies for user_roles
CREATE POLICY "Users can view own roles secure" 
ON public.user_roles FOR SELECT 
USING (user_id = auth.uid());

CREATE POLICY "Admins can view all roles secure" 
ON public.user_roles FOR SELECT 
USING (public.is_admin_secure());

CREATE POLICY "Admins can manage all roles secure" 
ON public.user_roles FOR ALL 
USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

-- 5. Secure profiles table to prevent privilege escalation
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admin access to all profiles" ON public.profiles;

CREATE POLICY "Users can view own profile secure" 
ON public.profiles FOR SELECT 
USING (id = auth.uid() OR public.is_admin_secure());

CREATE POLICY "Users can update own profile limited" 
ON public.profiles FOR UPDATE 
USING (id = auth.uid())
WITH CHECK (
  id = auth.uid() AND 
  -- Prevent non-admins from changing critical fields
  (OLD.role = NEW.role OR public.is_admin_secure()) AND
  (OLD.organization_id = NEW.organization_id OR public.is_admin_secure())
);

CREATE POLICY "Admins can manage all profiles" 
ON public.profiles FOR ALL 
USING (public.is_admin_secure())
WITH CHECK (public.is_admin_secure());

-- 6. Secure disease_progression_settings to prevent API token exposure
ALTER TABLE public.disease_progression_settings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage own disease settings" ON public.disease_progression_settings;
DROP POLICY IF EXISTS "Admins can view all disease settings" ON public.disease_progression_settings;

CREATE POLICY "Users can manage own disease settings" 
ON public.disease_progression_settings FOR ALL 
USING (user_id = auth.uid())
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Admins can view all disease settings" 
ON public.disease_progression_settings FOR SELECT 
USING (public.is_admin_secure());