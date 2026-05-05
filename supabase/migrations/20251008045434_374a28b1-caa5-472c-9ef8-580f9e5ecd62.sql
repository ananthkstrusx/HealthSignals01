-- Enable RLS on ai_training_logs if not already enabled
ALTER TABLE ai_training_logs ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Users can view all training logs" ON ai_training_logs;
DROP POLICY IF EXISTS "Service role can manage training logs" ON ai_training_logs;
DROP POLICY IF EXISTS "Users can view their own training logs" ON ai_training_logs;

-- Allow users to view all training logs (for monitoring purposes)
CREATE POLICY "Users can view all training logs"
  ON ai_training_logs
  FOR SELECT
  USING (true);

-- Allow service role to insert/update training logs
CREATE POLICY "Service role can manage training logs"
  ON ai_training_logs
  FOR ALL
  USING (auth.role() = 'service_role')
  WITH CHECK (auth.role() = 'service_role');
