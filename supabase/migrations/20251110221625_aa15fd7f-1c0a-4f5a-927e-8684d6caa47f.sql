-- Add password expiration tracking to profiles
ALTER TABLE public.profiles 
ADD COLUMN IF NOT EXISTS password_expires_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS password_last_changed_at TIMESTAMP WITH TIME ZONE;

-- Create password change audit log table
CREATE TABLE IF NOT EXISTS public.password_change_audit_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  changed_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  changed_by_email TEXT,
  ip_address INET,
  user_agent TEXT,
  change_type TEXT NOT NULL CHECK (change_type IN ('admin_reset', 'self_change', 'forced_reset')),
  success BOOLEAN NOT NULL DEFAULT true,
  failure_reason TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.password_change_audit_log ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own password change history
CREATE POLICY "Users can view own password change history"
ON public.password_change_audit_log
FOR SELECT
USING (
  auth.uid() = user_id OR 
  public.is_admin_or_super_user()
);

-- Policy: Only admins can view all audit logs
CREATE POLICY "Admins can view all password change audits"
ON public.password_change_audit_log
FOR SELECT
USING (public.is_admin_or_super_user());

-- Index for performance
CREATE INDEX IF NOT EXISTS idx_password_audit_user_id ON public.password_change_audit_log(user_id);
CREATE INDEX IF NOT EXISTS idx_password_audit_changed_by ON public.password_change_audit_log(changed_by);
CREATE INDEX IF NOT EXISTS idx_password_audit_created_at ON public.password_change_audit_log(created_at DESC);

-- Function to check if password is expired
CREATE OR REPLACE FUNCTION public.is_password_expired(p_user_id UUID)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
DECLARE
  expiration_date TIMESTAMP WITH TIME ZONE;
BEGIN
  SELECT password_expires_at INTO expiration_date
  FROM public.profiles
  WHERE id = p_user_id;
  
  -- If no expiration date set, password doesn't expire
  IF expiration_date IS NULL THEN
    RETURN false;
  END IF;
  
  -- Check if current time is past expiration
  RETURN now() > expiration_date;
END;
$$;

-- Function to get days until password expires
CREATE OR REPLACE FUNCTION public.days_until_password_expires(p_user_id UUID)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $$
DECLARE
  expiration_date TIMESTAMP WITH TIME ZONE;
  days_remaining INTEGER;
BEGIN
  SELECT password_expires_at INTO expiration_date
  FROM public.profiles
  WHERE id = p_user_id;
  
  -- If no expiration date, return NULL
  IF expiration_date IS NULL THEN
    RETURN NULL;
  END IF;
  
  -- Calculate days remaining
  days_remaining := EXTRACT(DAY FROM (expiration_date - now()));
  
  RETURN days_remaining;
END;
$$;

COMMENT ON TABLE public.password_change_audit_log IS 'Comprehensive audit log for all password changes including admin actions';
COMMENT ON FUNCTION public.is_password_expired IS 'Check if a user password has expired';
COMMENT ON FUNCTION public.days_until_password_expires IS 'Get number of days until password expires';