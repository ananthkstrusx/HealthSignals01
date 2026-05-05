
-- 1) Add new columns to organizations for industry and country
ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS industry text,
  ADD COLUMN IF NOT EXISTS country_name text;

-- Note:
-- - Columns are nullable to avoid breaking existing data and to allow gradual backfill.
-- - Existing RLS policies already allow admin users to update organizations.
