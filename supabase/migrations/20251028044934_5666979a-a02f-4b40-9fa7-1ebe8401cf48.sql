-- Fix the audit trigger function to use correct field name
CREATE OR REPLACE FUNCTION public.log_medical_team_modifications()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public', 'auth'
AS $function$
BEGIN
  INSERT INTO public.security_audit_log (
    user_id,
    action,
    resource_type,
    resource_id,
    details
  ) VALUES (
    auth.uid(),
    TG_OP || '_medical_team',
    'medical_teams',
    COALESCE(NEW.id, OLD.id)::text,
    jsonb_build_object(
      'operation', TG_OP,
      'team_member_name', COALESCE(NEW.name, OLD.name),
      'role', COALESCE(NEW.role, OLD.role),
      'specialty', COALESCE(NEW.specialty, OLD.specialty),
      'sensitive_data_modified', true,
      'timestamp', now()
    )
  );
  
  RETURN COALESCE(NEW, OLD);
END;
$function$;