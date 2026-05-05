-- Fix ambiguous column reference in check_scan_lockout function
CREATE OR REPLACE FUNCTION public.check_scan_lockout(p_user_id UUID, p_device_id TEXT DEFAULT 'default')
RETURNS TABLE(is_locked BOOLEAN, failed_attempts INTEGER, locked_until TIMESTAMPTZ, remaining_seconds INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Clear expired lockouts using explicit table reference
  UPDATE vitalfusion_scan_lockouts sl
  SET is_locked = FALSE, failed_attempts = 0, failure_reasons = '{}', locked_at = NULL, locked_until = NULL, updated_at = NOW()
  WHERE sl.user_id = p_user_id AND sl.device_id = p_device_id AND sl.is_locked = TRUE AND sl.locked_until < NOW();
  
  RETURN QUERY
  SELECT 
    COALESCE(sl.is_locked, FALSE),
    COALESCE(sl.failed_attempts, 0),
    sl.locked_until,
    CASE WHEN sl.locked_until IS NOT NULL AND sl.locked_until > NOW() 
      THEN EXTRACT(EPOCH FROM (sl.locked_until - NOW()))::INTEGER ELSE 0 END
  FROM vitalfusion_scan_lockouts sl
  WHERE sl.user_id = p_user_id AND sl.device_id = p_device_id;
  
  IF NOT FOUND THEN
    RETURN QUERY SELECT FALSE, 0, NULL::TIMESTAMPTZ, 0;
  END IF;
END;
$$;