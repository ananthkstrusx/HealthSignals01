-- Fix audit_profile_changes trigger to handle missing insurance_info field

CREATE OR REPLACE FUNCTION public.audit_profile_changes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Log all profile modifications for audit trail
  INSERT INTO public.security_audit_log (
    user_id,
    action,
    resource_type,
    resource_id,
    details
  ) VALUES (
    auth.uid(),
    TG_OP || '_profile',
    'profile_pii',
    COALESCE(NEW.id, OLD.id)::text,
    jsonb_build_object(
      'modified_fields', CASE 
        WHEN TG_OP = 'UPDATE' THEN jsonb_build_object(
          'contact_email_changed', (OLD.contact_email IS DISTINCT FROM NEW.contact_email),
          'address_changed', (OLD.address IS DISTINCT FROM NEW.address)
        )
        WHEN TG_OP = 'INSERT' THEN jsonb_build_object(
          'profile_created', true
        )
        ELSE '{}'::jsonb
      END,
      'timestamp', now(),
      'operation', TG_OP,
      'ip_address', current_setting('request.headers', true)::json->>'x-forwarded-for'
    )
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$$;