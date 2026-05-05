-- Create password_history table to track previous passwords
CREATE TABLE IF NOT EXISTS public.password_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  password_hash TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Create index for faster lookups
CREATE INDEX idx_password_history_user_id ON public.password_history(user_id);
CREATE INDEX idx_password_history_created_at ON public.password_history(created_at DESC);

-- Enable RLS
ALTER TABLE public.password_history ENABLE ROW LEVEL SECURITY;

-- Only allow service role to access password history (for security)
-- Regular users should never see their password history
CREATE POLICY "Service role can manage password history"
ON public.password_history
FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Function to clean up old password history (keep only last 5 passwords per user)
CREATE OR REPLACE FUNCTION public.cleanup_old_password_history()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Delete all but the 5 most recent password hashes for this user
  DELETE FROM public.password_history
  WHERE user_id = NEW.user_id
  AND id NOT IN (
    SELECT id
    FROM public.password_history
    WHERE user_id = NEW.user_id
    ORDER BY created_at DESC
    LIMIT 5
  );
  
  RETURN NEW;
END;
$$;

-- Trigger to automatically cleanup old passwords
CREATE TRIGGER trigger_cleanup_password_history
AFTER INSERT ON public.password_history
FOR EACH ROW
EXECUTE FUNCTION public.cleanup_old_password_history();

-- Add comment for documentation
COMMENT ON TABLE public.password_history IS 'Stores hashed password history to prevent password reuse. Automatically keeps only the 5 most recent passwords per user.';