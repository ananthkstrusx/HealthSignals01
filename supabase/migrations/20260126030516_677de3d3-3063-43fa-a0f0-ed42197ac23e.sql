-- Fix overly permissive RLS policies (USING(true) or WITH CHECK(true))
-- These policies should require authenticated users instead of being open to everyone

-- 1. Fix acuvital_access_audit insert policy
DROP POLICY IF EXISTS "insert_audit_logs" ON public.acuvital_access_audit;
CREATE POLICY "Authenticated users can insert audit logs" 
ON public.acuvital_access_audit 
FOR INSERT 
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

-- 2. Fix pllm_audit_logs insert policy  
DROP POLICY IF EXISTS "Service role can insert audit logs" ON public.pllm_audit_logs;
CREATE POLICY "Authenticated users can insert audit logs"
ON public.pllm_audit_logs
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

-- 3. Fix pllm_hypotheses insert policy
DROP POLICY IF EXISTS "Service role can insert hypotheses" ON public.pllm_hypotheses;
CREATE POLICY "Authenticated users can insert hypotheses"
ON public.pllm_hypotheses
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

-- 4. Fix pllm_learning_artifacts insert policy
DROP POLICY IF EXISTS "Service role can insert learning artifacts" ON public.pllm_learning_artifacts;
CREATE POLICY "Authenticated users can insert learning artifacts"
ON public.pllm_learning_artifacts
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

-- 5. Fix pllm_pattern_discoveries policy (ALL with true/true)
DROP POLICY IF EXISTS "Service role only for pattern discoveries" ON public.pllm_pattern_discoveries;
CREATE POLICY "Authenticated users can manage pattern discoveries"
ON public.pllm_pattern_discoveries
FOR ALL
TO authenticated
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- 6. Fix pllm_snapshot_ingestion insert policy
DROP POLICY IF EXISTS "Service role can insert snapshot ingestion" ON public.pllm_snapshot_ingestion;
CREATE POLICY "Authenticated users can insert snapshot ingestion"
ON public.pllm_snapshot_ingestion
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);

-- 7. Fix pllm_snapshot_ingestion update policy
DROP POLICY IF EXISTS "Service role can update snapshot ingestion" ON public.pllm_snapshot_ingestion;
CREATE POLICY "Authenticated users can update snapshot ingestion"
ON public.pllm_snapshot_ingestion
FOR UPDATE
TO authenticated
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);

-- 8. Fix pllm_temporal_states policy (ALL with true/true)
DROP POLICY IF EXISTS "Service role only for temporal states" ON public.pllm_temporal_states;
CREATE POLICY "Authenticated users can manage temporal states"
ON public.pllm_temporal_states
FOR ALL
TO authenticated
USING (auth.uid() IS NOT NULL)
WITH CHECK (auth.uid() IS NOT NULL);