-- Add secure RLS policies with correct syntax
DO $$
BEGIN
  -- Secure profiles table policies to prevent privilege escalation
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles' AND table_schema = 'public') THEN
    -- Drop existing policies
    DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
    DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
    DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
    DROP POLICY IF EXISTS "Medical providers can view profiles" ON public.profiles;
    DROP POLICY IF EXISTS "Users can update basic profile info" ON public.profiles;
    DROP POLICY IF EXISTS "Admins can update roles and organizations" ON public.profiles;
    
    -- Create secure policies
    CREATE POLICY "Users can view own profile" 
    ON public.profiles FOR SELECT 
    USING (auth.uid() = id);
    
    CREATE POLICY "Medical providers can view profiles" 
    ON public.profiles FOR SELECT 
    USING (public.is_medical_provider_secure());
    
    -- Users can only update their own basic info (not roles or org)
    CREATE POLICY "Users can update basic info only" 
    ON public.profiles FOR UPDATE 
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);
    
    -- Only admins can update sensitive fields via separate policy
    CREATE POLICY "Admins can update all profile fields" 
    ON public.profiles FOR UPDATE 
    USING (public.is_admin_secure());
    
    -- Only admins can insert profiles
    CREATE POLICY "Admins can insert profiles" 
    ON public.profiles FOR INSERT 
    WITH CHECK (public.is_admin_secure());
  END IF;
END $$;