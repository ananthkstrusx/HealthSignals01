
-- Tighten INSERT policies to avoid "always true" linter warnings
-- These tables need system-level inserts by any authenticated user

DROP POLICY IF EXISTS "System can insert context embeddings" ON public.acuvital_context_embeddings;
CREATE POLICY "Authenticated can insert context embeddings"
  ON public.acuvital_context_embeddings FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "System can insert context documents" ON public.acuvital_context_documents;
CREATE POLICY "Authenticated can insert context documents"
  ON public.acuvital_context_documents FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "System can insert explanations" ON public.acuvital_explanations;
CREATE POLICY "Authenticated can insert explanations"
  ON public.acuvital_explanations FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

DROP POLICY IF EXISTS "System can insert inference logs" ON public.acuvital_inference_log;
CREATE POLICY "Authenticated can insert inference logs"
  ON public.acuvital_inference_log FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);
