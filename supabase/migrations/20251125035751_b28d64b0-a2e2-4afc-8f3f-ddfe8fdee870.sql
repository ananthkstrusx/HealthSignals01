-- Fix nurse_incident_reports foreign key constraint
-- Remove FK constraint on senior_id since seniors are not auth users

-- 1. Drop the foreign key constraint on senior_id
ALTER TABLE public.nurse_incident_reports
DROP CONSTRAINT IF EXISTS nurse_incident_reports_senior_id_fkey;

-- Note: Keep the foreign key constraints on reported_by and resolved_by
-- since those should be actual users with auth accounts (nurses, physicians)