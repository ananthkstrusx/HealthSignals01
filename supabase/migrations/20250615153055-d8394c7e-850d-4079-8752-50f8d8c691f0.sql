
-- 1. Create the neuropsych_index_reference_ranges table.
CREATE TABLE public.neuropsych_index_reference_ranges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  index_key text NOT NULL, -- e.g., "CLI", "ESI", etc.
  index_label text NOT NULL,
  normal_min numeric,
  normal_max numeric,
  abnormal_threshold numeric,
  evaluation_direction text CHECK (evaluation_direction IN ('>', '<')) NOT NULL,
  reference_model text,
  unit text,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- 2. Enable Row Level Security (RLS) so only super_admin and org_admin users can modify, others can read.
ALTER TABLE public.neuropsych_index_reference_ranges ENABLE ROW LEVEL SECURITY;

-- 3. Policy: Allow read to all authenticated users.
CREATE POLICY "Read neuropsych reference ranges" ON public.neuropsych_index_reference_ranges
  FOR SELECT USING (true);

-- 4. Policy: Only 'super_user' or 'org_admin' can insert/update/delete.
-- This uses a security definer function to check the user's role.
-- (Assumes such role mechanism is implemented as in your schema.)

CREATE POLICY "Only admins can insert" ON public.neuropsych_index_reference_ranges
  FOR INSERT WITH CHECK (public.is_admin_user());
CREATE POLICY "Only admins can update" ON public.neuropsych_index_reference_ranges
  FOR UPDATE USING (public.is_admin_user());
CREATE POLICY "Only admins can delete" ON public.neuropsych_index_reference_ranges
  FOR DELETE USING (public.is_admin_user());

-- 5. Update trigger to auto-update updated_at
CREATE OR REPLACE FUNCTION public.update_neuropsych_index_reference_ranges_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_updated_at_neuropsych_index_reference_ranges ON public.neuropsych_index_reference_ranges;

CREATE TRIGGER set_updated_at_neuropsych_index_reference_ranges
  BEFORE UPDATE ON public.neuropsych_index_reference_ranges
  FOR EACH ROW
  EXECUTE FUNCTION public.update_neuropsych_index_reference_ranges_updated_at();

