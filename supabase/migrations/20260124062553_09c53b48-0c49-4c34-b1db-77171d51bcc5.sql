-- Fix the overly permissive insert policy
DROP POLICY IF EXISTS "system_insert_ai_audit" ON acuvital_ai_audit;

-- Create proper insert policy - users can only insert records where they are the viewer
CREATE POLICY "users_insert_own_ai_audit" ON acuvital_ai_audit
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = viewer_id);