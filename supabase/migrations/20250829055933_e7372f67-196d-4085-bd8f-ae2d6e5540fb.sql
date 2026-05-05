-- Add missing RLS policies for tables without them
DO $$
BEGIN
  -- Check if we need to add policies for specific tables that might be missing them
  
  -- Add RLS policies for user_roles table if missing
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'user_roles' AND policyname = 'Users can view their own roles'
  ) THEN
    ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
    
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

  -- Secure profiles table policies to prevent privilege escalation
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles' AND table_schema = 'public') THEN
    -- Drop and recreate policies to prevent role-based privilege escalation
    DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;
    DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
    DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
    DROP POLICY IF EXISTS "Medical providers can view profiles" ON public.profiles;
    DROP POLICY IF EXISTS "Users can update basic profile info" ON public.profiles;
    DROP POLICY IF EXISTS "Admins can update roles and organizations" ON public.profiles;
    
    CREATE POLICY "Users can view their own profile" 
    ON public.profiles FOR SELECT 
    USING (auth.uid() = id);
    
    CREATE POLICY "Medical providers can view profiles" 
    ON public.profiles FOR SELECT 
    USING (public.is_medical_provider_secure());
    
    -- Users can only update non-sensitive fields, prevent role escalation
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