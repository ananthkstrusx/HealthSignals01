-- Fix the INSERT policy for ASD sessions to include WITH CHECK constraint

-- Drop and recreate the INSERT policy with proper WITH CHECK constraint
DROP POLICY IF EXISTS "Users can create their own ASD sessions" ON public.asd_sessions;

CREATE POLICY "Users can create their own ASD sessions" ON public.asd_sessions
    FOR INSERT 
    WITH CHECK (auth.uid() = user_id);

-- Add trigger to automatically set updated_at timestamp if it doesn't exist
CREATE OR REPLACE FUNCTION public.update_asd_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger if it doesn't exist
DROP TRIGGER IF EXISTS update_asd_sessions_updated_at_trigger ON public.asd_sessions;
CREATE TRIGGER update_asd_sessions_updated_at_trigger
    BEFORE UPDATE ON public.asd_sessions
    FOR EACH ROW
    EXECUTE FUNCTION public.update_asd_sessions_updated_at();