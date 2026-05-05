-- Fix RLS policies with overly permissive USING (true) or WITH CHECK (true)
-- CORRECTED: Removed reference to non-existent organization_members table

-- =====================================================
-- 1. abse_device_calibration_profiles - Keep permissive (device-based, not user-based)
-- These are shared device calibration profiles used across users
-- =====================================================
-- No change needed - device profiles are intentionally shared

-- =====================================================
-- 2. account_lockouts - System security table
-- =====================================================
DROP POLICY IF EXISTS "System can insert lockouts" ON public.account_lockouts;
DROP POLICY IF EXISTS "Service role can insert lockouts" ON public.account_lockouts;

CREATE POLICY "Admins can insert lockouts" 
ON public.account_lockouts 
FOR INSERT TO authenticated 
WITH CHECK (
  auth.uid() = user_id 
  OR auth.uid() IN (SELECT user_id FROM user_roles WHERE role IN ('super_user', 'org_admin'))
);

-- =====================================================
-- 3. ai_training_logs - ML training metrics
-- =====================================================
DROP POLICY IF EXISTS "System can insert training logs" ON public.ai_training_logs;
DROP POLICY IF EXISTS "Authenticated users can insert training logs" ON public.ai_training_logs;

CREATE POLICY "Authenticated users can insert training logs" 
ON public.ai_training_logs 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================================
-- 4. ai_wellbeing_langgraph_executions - User-owned
-- =====================================================
DROP POLICY IF EXISTS "System can update executions" ON public.ai_wellbeing_langgraph_executions;
DROP POLICY IF EXISTS "Users can update their own executions" ON public.ai_wellbeing_langgraph_executions;

CREATE POLICY "Users can update their own executions" 
ON public.ai_wellbeing_langgraph_executions 
FOR UPDATE TO authenticated 
USING (auth.uid() = user_id);

-- =====================================================
-- 5. alcoa_audit_logs - HIPAA audit trail
-- =====================================================
DROP POLICY IF EXISTS "alcoa_logs_insert_all" ON public.alcoa_audit_logs;
DROP POLICY IF EXISTS "Authenticated can insert audit logs" ON public.alcoa_audit_logs;

CREATE POLICY "Authenticated can insert audit logs" 
ON public.alcoa_audit_logs 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================================
-- 6. auth_attempts - Security logging
-- =====================================================
DROP POLICY IF EXISTS "System can insert auth attempts" ON public.auth_attempts;
DROP POLICY IF EXISTS "Authenticated can log auth attempts" ON public.auth_attempts;

CREATE POLICY "Authenticated can log auth attempts" 
ON public.auth_attempts 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================================
-- 7. avatar_biomarker_sessions - Patient-owned
-- =====================================================
DROP POLICY IF EXISTS "System can create biomarker sessions" ON public.avatar_biomarker_sessions;
DROP POLICY IF EXISTS "Users can create their own biomarker sessions" ON public.avatar_biomarker_sessions;

CREATE POLICY "Users can create their own biomarker sessions" 
ON public.avatar_biomarker_sessions 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() = patient_id);

-- =====================================================
-- 8. avatar_usage_logs - Optional user_id
-- =====================================================
DROP POLICY IF EXISTS "System can create usage logs" ON public.avatar_usage_logs;
DROP POLICY IF EXISTS "Authenticated can create usage logs" ON public.avatar_usage_logs;

CREATE POLICY "Authenticated can create usage logs" 
ON public.avatar_usage_logs 
FOR INSERT TO authenticated 
WITH CHECK (user_id IS NULL OR auth.uid() = user_id);

-- =====================================================
-- 9. cognitive_domain_scores
-- =====================================================
DROP POLICY IF EXISTS "System can create domain scores" ON public.cognitive_domain_scores;
DROP POLICY IF EXISTS "Authenticated can create domain scores" ON public.cognitive_domain_scores;

CREATE POLICY "Authenticated can create domain scores" 
ON public.cognitive_domain_scores 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================================
-- 10. cognitive_fusion_results
-- =====================================================
DROP POLICY IF EXISTS "System can create fusion results" ON public.cognitive_fusion_results;
DROP POLICY IF EXISTS "Authenticated can create fusion results" ON public.cognitive_fusion_results;

CREATE POLICY "Authenticated can create fusion results" 
ON public.cognitive_fusion_results 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================================
-- 11. cognitive_longitudinal_tracking - User-owned
-- =====================================================
DROP POLICY IF EXISTS "System can create longitudinal tracking" ON public.cognitive_longitudinal_tracking;
DROP POLICY IF EXISTS "Users can create their own longitudinal tracking" ON public.cognitive_longitudinal_tracking;

CREATE POLICY "Users can create their own longitudinal tracking" 
ON public.cognitive_longitudinal_tracking 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() = user_id);

-- =====================================================
-- 12. consent_audit_log - HIPAA compliance
-- =====================================================
DROP POLICY IF EXISTS "System can insert audit logs" ON public.consent_audit_log;
DROP POLICY IF EXISTS "Authenticated can insert consent audit logs" ON public.consent_audit_log;

CREATE POLICY "Authenticated can insert consent audit logs" 
ON public.consent_audit_log 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================================
-- 13. integration_audit_trails
-- =====================================================
DROP POLICY IF EXISTS "System can create audit trails" ON public.integration_audit_trails;
DROP POLICY IF EXISTS "Authenticated can create audit trails" ON public.integration_audit_trails;

CREATE POLICY "Authenticated can create audit trails" 
ON public.integration_audit_trails 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================================
-- 14. medical_team_notifications
-- =====================================================
DROP POLICY IF EXISTS "System can create notifications" ON public.medical_team_notifications;
DROP POLICY IF EXISTS "Authenticated can create medical notifications" ON public.medical_team_notifications;

CREATE POLICY "Authenticated can create medical notifications" 
ON public.medical_team_notifications 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================================
-- 15. ml_training_metrics
-- =====================================================
DROP POLICY IF EXISTS "System can insert training metrics" ON public.ml_training_metrics;
DROP POLICY IF EXISTS "Authenticated can insert ML training metrics" ON public.ml_training_metrics;

CREATE POLICY "Authenticated can insert ML training metrics" 
ON public.ml_training_metrics 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================================
-- 16. neuropsych_audit_logs - User-owned
-- =====================================================
DROP POLICY IF EXISTS "System can insert audit logs" ON public.neuropsych_audit_logs;
DROP POLICY IF EXISTS "Users can insert their own neuropsych audit logs" ON public.neuropsych_audit_logs;

CREATE POLICY "Users can insert their own neuropsych audit logs" 
ON public.neuropsych_audit_logs 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() = user_id);

-- =====================================================
-- 17. neuropsych_llm_training_metrics
-- =====================================================
DROP POLICY IF EXISTS "System can insert training metrics" ON public.neuropsych_llm_training_metrics;
DROP POLICY IF EXISTS "Authenticated can insert LLM training metrics" ON public.neuropsych_llm_training_metrics;

CREATE POLICY "Authenticated can insert LLM training metrics" 
ON public.neuropsych_llm_training_metrics 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================================
-- 18. notification_channel_usage - Admin only
-- =====================================================
DROP POLICY IF EXISTS "Org admins and super_user can insert usage" ON public.notification_channel_usage;
DROP POLICY IF EXISTS "Org admins and super_user can update usage" ON public.notification_channel_usage;
DROP POLICY IF EXISTS "Org members can insert notification usage" ON public.notification_channel_usage;
DROP POLICY IF EXISTS "Org members can update notification usage" ON public.notification_channel_usage;

CREATE POLICY "Admins can insert notification usage" 
ON public.notification_channel_usage 
FOR INSERT TO authenticated 
WITH CHECK (
  auth.uid() IN (SELECT user_id FROM user_roles WHERE role IN ('super_user', 'org_admin'))
);

CREATE POLICY "Admins can update notification usage" 
ON public.notification_channel_usage 
FOR UPDATE TO authenticated 
USING (
  auth.uid() IN (SELECT user_id FROM user_roles WHERE role IN ('super_user', 'org_admin'))
);

-- =====================================================
-- 19. organizations - Any authenticated user can create
-- =====================================================
DROP POLICY IF EXISTS "Authenticated users can create organizations" ON public.organizations;

CREATE POLICY "Authenticated users can create organizations" 
ON public.organizations 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================================
-- 20. password_reset_requests - Must be public (unauthenticated users need this)
-- This is intentionally permissive for the password reset flow
-- =====================================================
-- No change - password reset must work for non-authenticated users

-- =====================================================
-- 21. report_visibility_audit
-- =====================================================
DROP POLICY IF EXISTS "System can insert audit logs" ON public.report_visibility_audit;
DROP POLICY IF EXISTS "Authenticated can insert report audit logs" ON public.report_visibility_audit;

CREATE POLICY "Authenticated can insert report audit logs" 
ON public.report_visibility_audit 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================================
-- 22. senior_wellness_messages
-- =====================================================
DROP POLICY IF EXISTS "System can create wellness messages" ON public.senior_wellness_messages;
DROP POLICY IF EXISTS "Authenticated can create wellness messages" ON public.senior_wellness_messages;

CREATE POLICY "Authenticated can create wellness messages" 
ON public.senior_wellness_messages 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() IS NOT NULL);

-- =====================================================
-- 23. site_branding - Admin only
-- =====================================================
DROP POLICY IF EXISTS "Authenticated can insert logo" ON public.site_branding;
DROP POLICY IF EXISTS "Admins can insert branding" ON public.site_branding;

CREATE POLICY "Admins can insert branding" 
ON public.site_branding 
FOR INSERT TO authenticated 
WITH CHECK (
  auth.uid() IN (SELECT user_id FROM user_roles WHERE role IN ('super_user', 'org_admin'))
);

-- =====================================================
-- 24. skingpt_inference_results - User-owned
-- =====================================================
DROP POLICY IF EXISTS "System can create SkinGPT inference results" ON public.skingpt_inference_results;
DROP POLICY IF EXISTS "System can update SkinGPT inference results" ON public.skingpt_inference_results;
DROP POLICY IF EXISTS "Users can create their own SkinGPT results" ON public.skingpt_inference_results;
DROP POLICY IF EXISTS "Users can update their own SkinGPT results" ON public.skingpt_inference_results;

CREATE POLICY "Users can create their own SkinGPT results" 
ON public.skingpt_inference_results 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own SkinGPT results" 
ON public.skingpt_inference_results 
FOR UPDATE TO authenticated 
USING (auth.uid() = user_id);

-- =====================================================
-- 25. threshold_alerts - User-owned
-- =====================================================
DROP POLICY IF EXISTS "System can create alerts" ON public.threshold_alerts;
DROP POLICY IF EXISTS "Users can create their own alerts" ON public.threshold_alerts;

CREATE POLICY "Users can create their own alerts" 
ON public.threshold_alerts 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() = user_id);

-- =====================================================
-- 26. wound_ai_results
-- =====================================================
DROP POLICY IF EXISTS "System can insert AI results" ON public.wound_ai_results;
DROP POLICY IF EXISTS "Authenticated can insert wound AI results" ON public.wound_ai_results;

CREATE POLICY "Authenticated can insert wound AI results" 
ON public.wound_ai_results 
FOR INSERT TO authenticated 
WITH CHECK (auth.uid() IS NOT NULL);