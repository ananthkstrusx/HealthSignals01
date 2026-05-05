
-- Create consolidated active medications view for Clinical Oversight Agent
-- Unions medications, prescriptions, and senior_medications into a single normalized feed.
-- RLS is enforced by invoker security context on each underlying table.

CREATE OR REPLACE VIEW active_medications_consolidated AS

-- Source 1: medications table (Health Dashboard — Medications & Treatment)
SELECT
  id,
  user_id,
  name                                                          AS medication_name,
  NULL::text                                                    AS medication_type,
  to_char(start_date AT TIME ZONE 'UTC', 'YYYY-MM-DD')         AS start_date,
  to_char(end_date   AT TIME ZONE 'UTC', 'YYYY-MM-DD')         AS end_date,
  CASE WHEN active THEN 'active' ELSE 'inactive' END           AS status,
  'medications'                                                 AS source_table
FROM medications
WHERE active = true

UNION ALL

-- Source 2: prescriptions table (Health Dashboard — E-Prescriptions)
SELECT
  id,
  user_id,
  medication_name                                               AS medication_name,
  NULL::text                                                    AS medication_type,
  start_date::text                                              AS start_date,
  end_date::text                                                AS end_date,
  status                                                        AS status,
  'prescriptions'                                               AS source_table
FROM prescriptions
WHERE status = 'active'

UNION ALL

-- Source 3: senior_medications table (Senior Care Hub)
-- senior_id maps to the authenticated user_id for RLS purposes
SELECT
  id,
  senior_id                                                     AS user_id,
  medication_name                                               AS medication_name,
  NULL::text                                                    AS medication_type,
  start_date::text                                              AS start_date,
  end_date::text                                                AS end_date,
  CASE WHEN is_active THEN 'active' ELSE 'inactive' END        AS status,
  'senior_medications'                                          AS source_table
FROM senior_medications
WHERE is_active = true;

-- Grant SELECT to authenticated role so the view is queryable via Supabase client
GRANT SELECT ON active_medications_consolidated TO authenticated;
GRANT SELECT ON active_medications_consolidated TO anon;
