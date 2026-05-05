
-- Add 'test' to gidc_environment enum
ALTER TYPE gidc_environment ADD VALUE IF NOT EXISTS 'test';

-- Create bug fix audit table
CREATE TABLE public.gidc_bug_fixes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id TEXT NOT NULL,
  module_name TEXT NOT NULL,
  bug_description TEXT NOT NULL,
  fix_description TEXT,
  found_in_environment TEXT NOT NULL DEFAULT 'test',
  status TEXT NOT NULL DEFAULT 'open',
  reported_by UUID REFERENCES auth.users(id),
  reported_by_email TEXT,
  fixed_by UUID REFERENCES auth.users(id),
  fixed_by_email TEXT,
  verified_by UUID REFERENCES auth.users(id),
  verified_by_email TEXT,
  verified_at TIMESTAMPTZ,
  deployment_id UUID,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.gidc_bug_fixes ENABLE ROW LEVEL SECURITY;

-- Policies: authenticated users can view all bug fixes
CREATE POLICY "Authenticated users can view bug fixes"
ON public.gidc_bug_fixes
FOR SELECT
TO authenticated
USING (true);

-- Authenticated users can create bug fixes
CREATE POLICY "Authenticated users can create bug fixes"
ON public.gidc_bug_fixes
FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = reported_by);

-- Authenticated users can update bug fixes
CREATE POLICY "Authenticated users can update bug fixes"
ON public.gidc_bug_fixes
FOR UPDATE
TO authenticated
USING (true);

-- Index for efficient lookups
CREATE INDEX idx_gidc_bug_fixes_module ON public.gidc_bug_fixes(module_id);
CREATE INDEX idx_gidc_bug_fixes_status ON public.gidc_bug_fixes(status);

-- Updated_at trigger
CREATE TRIGGER update_gidc_bug_fixes_updated_at
BEFORE UPDATE ON public.gidc_bug_fixes
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
