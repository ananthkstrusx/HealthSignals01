-- SECURITY FIX: Create comprehensive security monitoring triggers
-- This migration creates automated security monitoring and alerting

-- Create security monitoring table for real-time alerts
CREATE TABLE IF NOT EXISTS public.security_monitoring_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_type TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  source_function TEXT,
  user_id UUID,
  event_data JSONB DEFAULT '{}',
  ip_address INET,
  user_agent TEXT,
  resolved BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  resolved_at TIMESTAMP WITH TIME ZONE,
  resolved_by UUID
);

-- Enable RLS on security monitoring
ALTER TABLE public.security_monitoring_events ENABLE ROW LEVEL SECURITY;

-- Only admins can view security events
CREATE POLICY "Admins can view security events" ON public.security_monitoring_events
  FOR SELECT USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() AND role IN ('super_user', 'org_admin')
    )
  );

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_security_events_type ON public.security_monitoring_events(event_type);
CREATE INDEX IF NOT EXISTS idx_security_events_severity ON public.security_monitoring_events(severity);
CREATE INDEX IF NOT EXISTS idx_security_events_created ON public.security_monitoring_events(created_at);
CREATE INDEX IF NOT EXISTS idx_security_events_unresolved ON public.security_monitoring_events(resolved) WHERE resolved = false;

-- Create function to log security events
CREATE OR REPLACE FUNCTION public.log_security_event_enhanced(
  p_event_type TEXT,
  p_severity TEXT,
  p_source_function TEXT DEFAULT NULL,
  p_event_data JSONB DEFAULT '{}',
  p_ip_address TEXT DEFAULT NULL
) RETURNS UUID AS $$
DECLARE
  event_id UUID;
BEGIN
  INSERT INTO public.security_monitoring_events (
    event_type,
    severity,
    source_function,
    user_id,
    event_data,
    ip_address
  ) VALUES (
    p_event_type,
    p_severity,
    p_source_function,
    auth.uid(),
    p_event_data,
    p_ip_address::INET
  ) RETURNING id INTO event_id;
  
  -- Auto-alert for critical events
  IF p_severity = 'critical' THEN
    -- Log to security_audit_log as well for compliance
    INSERT INTO public.security_audit_log (
      user_id, action, resource_type, resource_id, details
    ) VALUES (
      auth.uid(),
      'critical_security_event',
      'security_monitoring',
      event_id::TEXT,
      jsonb_build_object(
        'event_type', p_event_type,
        'severity', p_severity,
        'source_function', p_source_function,
        'timestamp', now()
      )
    );
  END IF;
  
  RETURN event_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public', 'auth';

-- Create function to monitor suspicious activity
CREATE OR REPLACE FUNCTION public.detect_suspicious_activity()
RETURNS TRIGGER AS $$
DECLARE
  recent_failures INTEGER;
  is_suspicious BOOLEAN := false;
BEGIN
  -- Check for rapid repeated failures
  IF NEW.action LIKE '%_failed' OR NEW.action = 'rate_limit_exceeded' THEN
    SELECT COUNT(*) INTO recent_failures
    FROM public.security_audit_log
    WHERE user_id = NEW.user_id
    AND action LIKE '%_failed'
    AND created_at > now() - interval '5 minutes';
    
    IF recent_failures >= 5 THEN
      is_suspicious := true;
    END IF;
  END IF;
  
  -- Log suspicious activity
  IF is_suspicious THEN
    PERFORM public.log_security_event_enhanced(
      'suspicious_activity_detected',
      'high',
      'security_audit_trigger',
      jsonb_build_object(
        'trigger_action', NEW.action,
        'recent_failures', recent_failures,
        'user_id', NEW.user_id
      )
    );
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public', 'auth';

-- Attach trigger to security audit log
DROP TRIGGER IF EXISTS trigger_detect_suspicious_activity ON public.security_audit_log;
CREATE TRIGGER trigger_detect_suspicious_activity
  AFTER INSERT ON public.security_audit_log
  FOR EACH ROW EXECUTE FUNCTION public.detect_suspicious_activity();

-- Create function to auto-resolve old events
CREATE OR REPLACE FUNCTION public.auto_resolve_old_security_events()
RETURNS INTEGER AS $$
DECLARE
  resolved_count INTEGER;
BEGIN
  UPDATE public.security_monitoring_events
  SET resolved = true, resolved_at = now()
  WHERE severity IN ('low', 'medium')
  AND created_at < now() - interval '7 days'
  AND resolved = false;
  
  GET DIAGNOSTICS resolved_count = ROW_COUNT;
  RETURN resolved_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = 'public', 'auth';