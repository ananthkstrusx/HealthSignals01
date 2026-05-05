-- Clean up corrupt GIDC manifest entries where -dev modules exist in prod environment
DELETE FROM public.gidc_module_manifests 
WHERE module_id LIKE '%-dev' AND environment = 'prod';

-- Also clean up any other malformed entries (module_id ending in -prod but in dev environment)
DELETE FROM public.gidc_module_manifests 
WHERE module_id LIKE '%-prod' AND environment = 'dev';