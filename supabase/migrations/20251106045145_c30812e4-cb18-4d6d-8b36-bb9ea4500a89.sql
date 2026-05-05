
-- Fix Security Definer View issue by setting security_invoker option
-- This ensures views use the permissions of the querying user, not the creator

-- Fix active_seniors view
ALTER VIEW active_seniors SET (security_invoker = on);

-- Fix pending_consents view
ALTER VIEW pending_consents SET (security_invoker = on);

-- Verify all views now have proper security settings
COMMENT ON VIEW active_seniors IS 'View of seniors with approved consent status - uses security invoker for proper RLS';
COMMENT ON VIEW pending_consents IS 'View of pending consent requests - uses security invoker for proper RLS';
