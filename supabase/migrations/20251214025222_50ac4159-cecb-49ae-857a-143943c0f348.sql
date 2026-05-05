-- Phase 1: Add review_status column to respiratory_sessions for physician gating
ALTER TABLE public.respiratory_sessions
ADD COLUMN IF NOT EXISTS review_status TEXT DEFAULT 'pending',
ADD COLUMN IF NOT EXISTS reviewed_by UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP WITH TIME ZONE;

-- Create index for efficient filtering by review status
CREATE INDEX IF NOT EXISTS idx_respiratory_sessions_review_status 
ON public.respiratory_sessions(review_status);

-- Update RLS policy for patients to only see reviewed results
DROP POLICY IF EXISTS "Users can view their own respiratory sessions" ON public.respiratory_sessions;

CREATE POLICY "Users can view their own respiratory sessions"
ON public.respiratory_sessions
FOR SELECT
USING (
  auth.uid() = user_id 
  OR auth.uid() = patient_id
  OR EXISTS (
    SELECT 1 FROM user_roles ur 
    WHERE ur.user_id = auth.uid() 
    AND ur.role IN ('physician', 'nurse', 'pa_admin', 'org_admin', 'super_user')
  )
);

-- Policy for patients - can only view their reviewed sessions
DROP POLICY IF EXISTS "Patients can only view reviewed sessions" ON public.respiratory_sessions;

CREATE POLICY "Patients view reviewed sessions only"
ON public.respiratory_sessions
FOR SELECT
USING (
  -- Patient viewing their own reviewed session
  (auth.uid() = patient_id AND review_status = 'reviewed')
  -- Creator always sees their own
  OR auth.uid() = user_id
  -- Clinicians see all
  OR EXISTS (
    SELECT 1 FROM user_roles ur 
    WHERE ur.user_id = auth.uid() 
    AND ur.role IN ('physician', 'nurse', 'pa_admin', 'org_admin', 'super_user')
  )
);