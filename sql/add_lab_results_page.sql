
-- Remove the incorrect lab_results entries (cleanup from previous mistake)
DELETE FROM public.role_based_consent_defaults WHERE page_key = 'lab_results';
DELETE FROM public.application_pages WHERE page_key = 'lab_results';

-- Add all missing Health Dashboard pages to application pages
INSERT INTO public.application_pages (page_key, page_name, page_description, category, route_path)
VALUES 
  ('health-vault', 'Health Dashboard', 'Personal health data management dashboard', 'Health Data', '/health-vault'),
  ('wearables-data', 'Wearables Data', 'Fitness tracker and smartwatch data', 'Health Data', '/health-vault/wearables-data'),
  ('device-data', 'Medical Device Data', 'Data from medical devices and monitors', 'Health Data', '/health-vault/device-data'),
  ('family-history', 'Family History', 'Family medical history and genetic information', 'Health Data', '/health-vault/family-history'),
  ('medication-treatments', 'Medications & Treatments', 'Current and past medications, treatment plans', 'Health Data', '/health-vault/medication')
ON CONFLICT (page_key) DO NOTHING;

-- Set role defaults for all Health Dashboard pages
INSERT INTO public.role_based_consent_defaults (role, page_key, default_granted)
VALUES 
  -- Health Dashboard main page
  ('physician', 'health-vault', true),
  ('nurse', 'health-vault', true),
  ('pa_admin', 'health-vault', false),
  ('org_admin', 'health-vault', true),
  ('patient', 'health-vault', true),
  
  -- Wearables Data
  ('physician', 'wearables-data', true),
  ('nurse', 'wearables-data', true),
  ('pa_admin', 'wearables-data', false),
  ('org_admin', 'wearables-data', true),
  ('patient', 'wearables-data', true),
  
  -- Medical Device Data
  ('physician', 'device-data', true),
  ('nurse', 'device-data', true),
  ('pa_admin', 'device-data', false),
  ('org_admin', 'device-data', true),
  ('patient', 'device-data', true),
  
  -- Family History
  ('physician', 'family-history', true),
  ('nurse', 'family-history', true),
  ('pa_admin', 'family-history', false),
  ('org_admin', 'family-history', true),
  ('patient', 'family-history', true),
  
  -- Medications & Treatments
  ('physician', 'medication-treatments', true),
  ('nurse', 'medication-treatments', true),
  ('pa_admin', 'medication-treatments', false),
  ('org_admin', 'medication-treatments', true),
  ('patient', 'medication-treatments', true)
ON CONFLICT (role, page_key) DO UPDATE SET default_granted = EXCLUDED.default_granted;
