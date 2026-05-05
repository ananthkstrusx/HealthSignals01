-- Add source tracking columns to vital_signs table for manual device input
ALTER TABLE public.vital_signs 
ADD COLUMN IF NOT EXISTS source_type TEXT DEFAULT 'self_test' 
  CHECK (source_type IN ('self_test', 'nurse_provider', 'ai_scan', 'import')),
ADD COLUMN IF NOT EXISTS recorded_by UUID REFERENCES auth.users(id),
ADD COLUMN IF NOT EXISTS recorder_name TEXT,
ADD COLUMN IF NOT EXISTS device_type TEXT,
ADD COLUMN IF NOT EXISTS notes TEXT;

-- Add index for filtering by source type
CREATE INDEX IF NOT EXISTS idx_vital_signs_source_type ON public.vital_signs(source_type);

-- Add comment for documentation
COMMENT ON COLUMN public.vital_signs.source_type IS 'Source of the reading: self_test (patient), nurse_provider, ai_scan, or import';
COMMENT ON COLUMN public.vital_signs.recorded_by IS 'User ID of the person who recorded this reading';
COMMENT ON COLUMN public.vital_signs.recorder_name IS 'Display name of the recorder for audit trail';
COMMENT ON COLUMN public.vital_signs.device_type IS 'Type of device used: bp_monitor, pulse_oximeter, smartwatch, other';
COMMENT ON COLUMN public.vital_signs.notes IS 'Optional notes about the reading';