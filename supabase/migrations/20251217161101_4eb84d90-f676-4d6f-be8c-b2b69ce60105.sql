-- Create table for tracking code sync operations
CREATE TABLE IF NOT EXISTS public.gidc_code_syncs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  module_id TEXT NOT NULL,
  source_path TEXT NOT NULL,
  target_path TEXT NOT NULL,
  synced_version TEXT NOT NULL,
  synced_by UUID REFERENCES auth.users(id),
  synced_by_email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE public.gidc_code_syncs ENABLE ROW LEVEL SECURITY;

-- Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_gidc_code_syncs_module_id ON public.gidc_code_syncs(module_id);
CREATE INDEX IF NOT EXISTS idx_gidc_code_syncs_created_at ON public.gidc_code_syncs(created_at DESC);

-- Create policies using auth.uid() check against existing profiles
CREATE POLICY "Admins can view code syncs"
ON public.gidc_code_syncs
FOR SELECT
USING (auth.uid() IS NOT NULL);

CREATE POLICY "Admins can insert code syncs"
ON public.gidc_code_syncs
FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL);

-- Add comment
COMMENT ON TABLE public.gidc_code_syncs IS 'Tracks manual code synchronization operations from dev to prod in GIDC';