-- Simple RLS fix without complex joins
-- Create minimal secure policies to fix infinite recursion
CREATE POLICY "simple_user_roles_select" 
ON public.user_roles 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "simple_profiles_select" 
ON public.profiles 
FOR SELECT 
USING (auth.uid() = id);

CREATE POLICY "simple_profiles_update" 
ON public.profiles 
FOR UPDATE 
USING (auth.uid() = id);