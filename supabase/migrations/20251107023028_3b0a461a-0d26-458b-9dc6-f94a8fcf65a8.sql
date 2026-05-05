-- Account Lockout System
-- Locks accounts after 10 failed login attempts
-- Provides admin unlock and email verification unlock mechanisms

-- Add lockout columns to auth_attempts table for tracking
ALTER TABLE auth_attempts ADD COLUMN IF NOT EXISTS account_locked BOOLEAN DEFAULT FALSE;
ALTER TABLE auth_attempts ADD COLUMN IF NOT EXISTS locked_at TIMESTAMPTZ;
ALTER TABLE auth_attempts ADD COLUMN IF NOT EXISTS locked_reason TEXT;

-- Create account_lockouts table for persistent lockout tracking
CREATE TABLE IF NOT EXISTS account_lockouts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL,
  user_id UUID,
  locked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  locked_reason TEXT NOT NULL,
  unlock_token TEXT UNIQUE,
  unlock_token_expires_at TIMESTAMPTZ,
  unlocked_at TIMESTAMPTZ,
  unlocked_by UUID,
  unlock_method TEXT CHECK (unlock_method IN ('admin', 'email_verification', 'auto_expire')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  failed_attempts_count INTEGER NOT NULL DEFAULT 0,
  last_attempt_at TIMESTAMPTZ,
  ip_addresses TEXT[],
  user_agents TEXT[],
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Create index for fast email lookups
CREATE INDEX IF NOT EXISTS idx_account_lockouts_email ON account_lockouts(email) WHERE is_active = TRUE;
CREATE INDEX IF NOT EXISTS idx_account_lockouts_token ON account_lockouts(unlock_token) WHERE unlock_token IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_account_lockouts_user_id ON account_lockouts(user_id) WHERE is_active = TRUE;

-- Enable RLS on account_lockouts
ALTER TABLE account_lockouts ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own lockouts
CREATE POLICY "Users can view their own lockouts"
ON account_lockouts
FOR SELECT
USING (
  auth.uid() = user_id
  OR auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role IN ('super_user', 'org_admin')
  )
);

-- Policy: Only admins can update lockouts
CREATE POLICY "Admins can update lockouts"
ON account_lockouts
FOR UPDATE
USING (
  auth.uid() IN (
    SELECT user_id FROM user_roles WHERE role IN ('super_user', 'org_admin')
  )
);

-- Policy: System can insert lockouts (bypass RLS for edge functions)
CREATE POLICY "System can insert lockouts"
ON account_lockouts
FOR INSERT
WITH CHECK (TRUE);

-- Function to check if account is locked
CREATE OR REPLACE FUNCTION check_account_lockout(p_email TEXT)
RETURNS TABLE (
  is_locked BOOLEAN,
  locked_at TIMESTAMPTZ,
  locked_reason TEXT,
  failed_attempts INTEGER,
  unlock_token TEXT
) 
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    al.is_active as is_locked,
    al.locked_at,
    al.locked_reason,
    al.failed_attempts_count as failed_attempts,
    al.unlock_token
  FROM account_lockouts al
  WHERE 
    al.email = LOWER(TRIM(p_email))
    AND al.is_active = TRUE
    AND al.unlocked_at IS NULL
  ORDER BY al.locked_at DESC
  LIMIT 1;
END;
$$;

-- Function to lock account after failed attempts
CREATE OR REPLACE FUNCTION lock_account(
  p_email TEXT,
  p_user_id UUID DEFAULT NULL,
  p_ip_address TEXT DEFAULT NULL,
  p_user_agent TEXT DEFAULT NULL,
  p_failed_attempts INTEGER DEFAULT 10
)
RETURNS UUID
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_lockout_id UUID;
  v_unlock_token TEXT;
BEGIN
  -- Generate unlock token (32 character random string)
  v_unlock_token := encode(gen_random_bytes(24), 'base64');
  v_unlock_token := replace(replace(replace(v_unlock_token, '+', ''), '/', ''), '=', '');
  
  -- Deactivate any existing active lockouts for this email
  UPDATE account_lockouts
  SET is_active = FALSE,
      updated_at = NOW()
  WHERE email = LOWER(TRIM(p_email))
    AND is_active = TRUE;
  
  -- Create new lockout
  INSERT INTO account_lockouts (
    email,
    user_id,
    locked_reason,
    unlock_token,
    unlock_token_expires_at,
    failed_attempts_count,
    last_attempt_at,
    ip_addresses,
    user_agents
  ) VALUES (
    LOWER(TRIM(p_email)),
    p_user_id,
    'Account locked due to ' || p_failed_attempts || ' failed login attempts',
    v_unlock_token,
    NOW() + INTERVAL '24 hours',
    p_failed_attempts,
    NOW(),
    ARRAY[p_ip_address]::TEXT[],
    ARRAY[p_user_agent]::TEXT[]
  )
  RETURNING id INTO v_lockout_id;
  
  -- Log the lockout event
  INSERT INTO security_audit_log (
    action,
    resource_type,
    resource_id,
    user_id,
    ip_address,
    details
  ) VALUES (
    'account_locked',
    'account_lockout',
    v_lockout_id::TEXT,
    p_user_id,
    p_ip_address,
    jsonb_build_object(
      'email', p_email,
      'failed_attempts', p_failed_attempts,
      'locked_at', NOW(),
      'unlock_token_expires_at', NOW() + INTERVAL '24 hours',
      'severity', 'high'
    )
  );
  
  RETURN v_lockout_id;
END;
$$;

-- Function to unlock account via email verification
CREATE OR REPLACE FUNCTION unlock_account_by_token(p_unlock_token TEXT)
RETURNS BOOLEAN
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_lockout_record RECORD;
BEGIN
  -- Find active lockout with this token
  SELECT * INTO v_lockout_record
  FROM account_lockouts
  WHERE unlock_token = p_unlock_token
    AND is_active = TRUE
    AND unlocked_at IS NULL
    AND unlock_token_expires_at > NOW();
  
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;
  
  -- Unlock the account
  UPDATE account_lockouts
  SET 
    is_active = FALSE,
    unlocked_at = NOW(),
    unlock_method = 'email_verification',
    updated_at = NOW()
  WHERE id = v_lockout_record.id;
  
  -- Log the unlock
  INSERT INTO security_audit_log (
    action,
    resource_type,
    resource_id,
    user_id,
    details
  ) VALUES (
    'account_unlocked',
    'account_lockout',
    v_lockout_record.id::TEXT,
    v_lockout_record.user_id,
    jsonb_build_object(
      'email', v_lockout_record.email,
      'unlock_method', 'email_verification',
      'unlocked_at', NOW(),
      'severity', 'medium'
    )
  );
  
  RETURN TRUE;
END;
$$;

-- Function for admin to unlock account
CREATE OR REPLACE FUNCTION admin_unlock_account(
  p_email TEXT,
  p_admin_user_id UUID
)
RETURNS BOOLEAN
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_lockout_record RECORD;
  v_is_admin BOOLEAN;
BEGIN
  -- Verify admin privileges
  SELECT EXISTS (
    SELECT 1 FROM user_roles
    WHERE user_id = p_admin_user_id
      AND role IN ('super_user', 'org_admin')
  ) INTO v_is_admin;
  
  IF NOT v_is_admin THEN
    RAISE EXCEPTION 'Insufficient privileges: admin role required';
  END IF;
  
  -- Find active lockout
  SELECT * INTO v_lockout_record
  FROM account_lockouts
  WHERE email = LOWER(TRIM(p_email))
    AND is_active = TRUE
    AND unlocked_at IS NULL
  ORDER BY locked_at DESC
  LIMIT 1;
  
  IF NOT FOUND THEN
    RETURN FALSE;
  END IF;
  
  -- Unlock the account
  UPDATE account_lockouts
  SET 
    is_active = FALSE,
    unlocked_at = NOW(),
    unlocked_by = p_admin_user_id,
    unlock_method = 'admin',
    updated_at = NOW()
  WHERE id = v_lockout_record.id;
  
  -- Log the admin unlock
  INSERT INTO security_audit_log (
    action,
    resource_type,
    resource_id,
    user_id,
    details
  ) VALUES (
    'account_unlocked',
    'account_lockout',
    v_lockout_record.id::TEXT,
    p_admin_user_id,
    jsonb_build_object(
      'email', v_lockout_record.email,
      'unlock_method', 'admin',
      'unlocked_by', p_admin_user_id,
      'unlocked_at', NOW(),
      'target_user_id', v_lockout_record.user_id,
      'severity', 'medium'
    )
  );
  
  RETURN TRUE;
END;
$$;

-- Function to auto-expire old lockouts (cleanup job)
CREATE OR REPLACE FUNCTION cleanup_expired_lockouts()
RETURNS INTEGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_expired_count INTEGER;
BEGIN
  -- Auto-expire lockouts older than 7 days
  UPDATE account_lockouts
  SET 
    is_active = FALSE,
    unlocked_at = NOW(),
    unlock_method = 'auto_expire',
    updated_at = NOW()
  WHERE 
    is_active = TRUE
    AND locked_at < NOW() - INTERVAL '7 days'
    AND unlocked_at IS NULL;
  
  GET DIAGNOSTICS v_expired_count = ROW_COUNT;
  
  RETURN v_expired_count;
END;
$$;

-- Create trigger to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_account_lockouts_updated_at()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

CREATE TRIGGER account_lockouts_updated_at
  BEFORE UPDATE ON account_lockouts
  FOR EACH ROW
  EXECUTE FUNCTION update_account_lockouts_updated_at();

-- Grant necessary permissions
GRANT SELECT ON account_lockouts TO authenticated;
GRANT EXECUTE ON FUNCTION check_account_lockout(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION lock_account(TEXT, UUID, TEXT, TEXT, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION unlock_account_by_token(TEXT) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION admin_unlock_account(TEXT, UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION cleanup_expired_lockouts() TO service_role;