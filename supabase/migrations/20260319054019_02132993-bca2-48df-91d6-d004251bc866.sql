
-- Drop overly permissive public SELECT policies
DROP POLICY IF EXISTS "Training logs are viewable by everyone" ON public.ai_training_logs;
DROP POLICY IF EXISTS "Users can view all training logs" ON public.ai_training_logs;

-- Restrict SELECT to admins/superusers only
CREATE POLICY "Admins can view training logs"
ON public.ai_training_logs
FOR SELECT
TO authenticated
USING (
  public.has_role(auth.uid(), 'admin')
  OR auth.uid() IN (
    SELECT ur.user_id FROM public.user_roles ur
    WHERE ur.role IN ('superuser', 'pa_admin')
  )
);
