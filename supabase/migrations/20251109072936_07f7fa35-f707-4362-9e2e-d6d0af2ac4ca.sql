-- Drop Population Health Module Tables and Dependencies

-- Drop policies first
DROP POLICY IF EXISTS "ph_patients_select" ON public.population_health_patients;
DROP POLICY IF EXISTS "ph_patients_insert" ON public.population_health_patients;
DROP POLICY IF EXISTS "ph_patients_update" ON public.population_health_patients;
DROP POLICY IF EXISTS "ph_patients_admin_all" ON public.population_health_patients;

DROP POLICY IF EXISTS "ph_scans_select" ON public.population_health_scans;
DROP POLICY IF EXISTS "ph_scans_insert" ON public.population_health_scans;
DROP POLICY IF EXISTS "ph_scans_update" ON public.population_health_scans;
DROP POLICY IF EXISTS "ph_scans_admin_all" ON public.population_health_scans;

DROP POLICY IF EXISTS "ph_alerts_select" ON public.population_health_alerts;
DROP POLICY IF EXISTS "ph_alerts_insert" ON public.population_health_alerts;
DROP POLICY IF EXISTS "ph_alerts_update" ON public.population_health_alerts;
DROP POLICY IF EXISTS "ph_alerts_admin_all" ON public.population_health_alerts;

DROP POLICY IF EXISTS "ph_dist_select" ON public.population_health_distribution;
DROP POLICY IF EXISTS "ph_dist_insert" ON public.population_health_distribution;
DROP POLICY IF EXISTS "ph_dist_update" ON public.population_health_distribution;
DROP POLICY IF EXISTS "ph_dist_admin_all" ON public.population_health_distribution;

-- Drop tables (cascade will handle foreign keys)
DROP TABLE IF EXISTS public.population_health_distribution CASCADE;
DROP TABLE IF EXISTS public.population_health_alerts CASCADE;
DROP TABLE IF EXISTS public.population_health_scans CASCADE;
DROP TABLE IF EXISTS public.population_health_patients CASCADE;
DROP TABLE IF EXISTS public.population_analytics_cache CASCADE;

-- Drop functions
DROP FUNCTION IF EXISTS public.can_access_population_health(uuid);
DROP FUNCTION IF EXISTS public.is_allowed_population_industry(uuid);

-- Drop enum type
DROP TYPE IF EXISTS public.population_identifier_type CASCADE;
DROP TYPE IF EXISTS public.population_alert_severity CASCADE;
DROP TYPE IF EXISTS public.population_alert_status CASCADE;
DROP TYPE IF EXISTS public.population_distribution_status CASCADE;
DROP TYPE IF EXISTS public.population_distribution_target_type CASCADE;