-- Drop legacy VitalFusion v2 tables (data already migrated to acuvital_* tables)
-- These tables are no longer used after the AcuVital One migration

-- Drop dependent tables first (foreign key references)
DROP TABLE IF EXISTS public.vitalfusion_v2_bias_monitoring CASCADE;
DROP TABLE IF EXISTS public.vitalfusion_v2_composite_indices CASCADE;
DROP TABLE IF EXISTS public.vitalfusion_v2_outputs CASCADE;
DROP TABLE IF EXISTS public.vitalfusion_v2_calibration CASCADE;
DROP TABLE IF EXISTS public.vitalfusion_v2_scans CASCADE;

-- Also clean up any orphaned scan lockout table if it exists
DROP TABLE IF EXISTS public.vitalfusion_scan_lockouts CASCADE;