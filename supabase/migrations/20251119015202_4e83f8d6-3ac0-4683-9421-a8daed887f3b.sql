-- Backfill profile for Liz Chang
-- User exists in auth.users and user_roles but missing profile entry

INSERT INTO public.profiles (
  id,
  contact_email,
  first_name,
  last_name,
  organization_id,
  role,
  is_active,
  created_at,
  updated_at
) VALUES (
  '19cc9fac-8d90-480c-890b-4bb0a57c092d',
  'liz@forecura.ai',
  'Liz',
  'Chang',
  'ac9cc54c-4d11-4ba8-a20f-ebedb21f5089', -- Forecura APAC
  'senior',
  true,
  NOW(),
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  contact_email = EXCLUDED.contact_email,
  first_name = EXCLUDED.first_name,
  last_name = EXCLUDED.last_name,
  organization_id = EXCLUDED.organization_id,
  role = EXCLUDED.role,
  is_active = EXCLUDED.is_active,
  updated_at = NOW();