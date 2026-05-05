-- Reset vitalfusion-prod version to be older than dev to enable delta detection
-- This is a one-time fix to establish version difference between dev and prod

UPDATE public.gidc_module_manifests 
SET 
  version = '1.0.1700000000000',
  last_updated = '2025-12-01T00:00:00Z'
WHERE module_id = 'vitalfusion-prod' AND environment = 'prod';

-- Also ensure any corrupt entries are cleaned up
DELETE FROM public.gidc_module_manifests 
WHERE module_id LIKE '%-dev' AND environment = 'prod';

DELETE FROM public.gidc_module_manifests 
WHERE module_id LIKE '%-prod' AND environment = 'dev';