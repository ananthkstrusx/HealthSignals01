-- Create authentication attempts tracking table for enhanced security
CREATE TABLE IF NOT EXISTS public.auth_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  ip_address TEXT NOT NULL,
  attempt_type TEXT NOT NULL CHECK (attempt_type IN ('login', 'signup', 'password_reset')),
  status TEXT NOT NULL CHECK (status IN ('success', 'failed', 'rate_limited')),
  failure_reason TEXT,
  user_agent TEXT,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_auth_attempts_email ON public.auth_attempts(email);
CREATE INDEX IF NOT EXISTS idx_auth_attempts_ip ON public.auth_attempts(ip_address);
CREATE INDEX IF NOT EXISTS idx_auth_attempts_created ON public.auth_attempts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_auth_attempts_status ON public.auth_attempts(status);

-- Enable RLS on auth_attempts
ALTER TABLE public.auth_attempts ENABLE ROW LEVEL SECURITY;

-- Only admins can view auth attempts
CREATE POLICY "Admins can view all auth attempts"
  ON public.auth_attempts
  FOR SELECT
  USING (public.has_role(auth.uid(), 'super_user') OR public.has_role(auth.uid(), 'org_admin'));

-- System can insert auth attempts (for edge functions)
CREATE POLICY "System can insert auth attempts"
  ON public.auth_attempts
  FOR INSERT
  WITH CHECK (true);

-- Create function to check authentication rate limits
CREATE OR REPLACE FUNCTION public.check_auth_rate_limit(
  p_email TEXT,
  p_ip_address TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  email_attempts INTEGER;
  ip_attempts INTEGER;
  is_blocked BOOLEAN := false;
  block_reason TEXT;
  retry_after INTEGER := 0;
BEGIN
  -- Check failed attempts by email in last 15 minutes
  SELECT COUNT(*) INTO email_attempts
  FROM public.auth_attempts
  WHERE email = p_email
    AND status = 'failed'
    AND created_at > now() - interval '15 minutes';

  -- Check failed attempts by IP in last 15 minutes
  SELECT COUNT(*) INTO ip_attempts
  FROM public.auth_attempts
  WHERE ip_address = p_ip_address
    AND status = 'failed'
    AND created_at > now() - interval '15 minutes';

  -- Apply progressive rate limiting
  IF email_attempts >= 10 THEN
    is_blocked := true;
    block_reason := 'Too many failed login attempts for this email';
    retry_after := 900; -- 15 minutes
  ELSIF ip_attempts >= 20 THEN
    is_blocked := true;
    block_reason := 'Too many failed login attempts from this IP address';
    retry_after := 900; -- 15 minutes
  ELSIF email_attempts >= 5 THEN
    -- Soft limit - add delay but don't block
    retry_after := 30; -- 30 seconds
  END IF;

  RETURN jsonb_build_object(
    'is_blocked', is_blocked,
    'email_attempts', email_attempts,
    'ip_attempts', ip_attempts,
    'block_reason', block_reason,
    'retry_after', retry_after
  );
END;
$$;

-- Create function to log authentication attempt
CREATE OR REPLACE FUNCTION public.log_auth_attempt(
  p_email TEXT,
  p_ip_address TEXT,
  p_attempt_type TEXT,
  p_status TEXT,
  p_failure_reason TEXT DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL,
  p_metadata JSONB DEFAULT '{}'
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  attempt_id UUID;
BEGIN
  INSERT INTO public.auth_attempts (
    email,
    ip_address,
    attempt_type,
    status,
    failure_reason,
    user_agent,
    metadata
  ) VALUES (
    p_email,
    p_ip_address,
    p_attempt_type,
    p_status,
    p_failure_reason,
    p_user_agent,
    p_metadata
  )
  RETURNING id INTO attempt_id;

  -- Log to security audit if failed or rate limited
  IF p_status IN ('failed', 'rate_limited') THEN
    INSERT INTO public.security_audit_log (
      user_id,
      action,
      category,
      resource_type,
      details
    ) VALUES (
      NULL,
      CASE 
        WHEN p_status = 'rate_limited' THEN 'auth_rate_limited'
        ELSE 'auth_failed'
      END,
      'authentication',
      'auth_attempt',
      jsonb_build_object(
        'email', p_email,
        'ip_address', p_ip_address,
        'attempt_type', p_attempt_type,
        'failure_reason', p_failure_reason
      )
    );
  END IF;

  RETURN attempt_id;
END;
$$;

-- Create function to clear old auth attempts (cleanup job)
CREATE OR REPLACE FUNCTION public.cleanup_old_auth_attempts()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  -- Delete auth attempts older than 30 days
  DELETE FROM public.auth_attempts
  WHERE created_at < now() - interval '30 days';
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  RETURN deleted_count;
END;
$$;

-- Add helpful comments
COMMENT ON TABLE public.auth_attempts IS 'Tracks all authentication attempts for rate limiting and security monitoring';
COMMENT ON FUNCTION public.check_auth_rate_limit IS 'Checks if email or IP should be rate limited based on failed attempts';
COMMENT ON FUNCTION public.log_auth_attempt IS 'Logs authentication attempts with automatic security audit integration';
COMMENT ON FUNCTION public.cleanup_old_auth_attempts IS 'Removes auth attempts older than 30 days for data retention compliance';