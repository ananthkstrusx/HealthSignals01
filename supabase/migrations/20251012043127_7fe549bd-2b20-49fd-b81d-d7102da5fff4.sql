-- Fix RLS policies for avatar_usage_logs
CREATE POLICY "System can create usage logs"
  ON public.avatar_usage_logs FOR INSERT
  WITH CHECK (true);

-- Admin policies for avatar management
CREATE POLICY "Admins can view all avatar profiles"
  ON public.avatar_profiles FOR SELECT
  USING (is_admin_or_super_user());

CREATE POLICY "Admins can manage biomarker sessions"
  ON public.avatar_biomarker_sessions FOR ALL
  USING (is_admin_or_super_user());

CREATE POLICY "Admins can view all conversations"
  ON public.avatar_conversations FOR SELECT
  USING (is_admin_or_super_user());

CREATE POLICY "Admins can view all usage logs"
  ON public.avatar_usage_logs FOR SELECT
  USING (is_admin_or_super_user());