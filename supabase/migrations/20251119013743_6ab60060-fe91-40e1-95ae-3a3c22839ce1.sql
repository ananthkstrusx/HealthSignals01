-- Create Keith Tan's profile with Forecura APAC organization
INSERT INTO public.profiles (
  id,
  first_name,
  last_name,
  contact_email,
  organization_id,
  is_active
)
VALUES (
  'd8f8ef97-e44c-45ed-82d5-6f2f40faae2a',
  'Keith',
  'Tan',
  'keith@forecura.ai',
  'ac9cc54c-4d11-4ba8-a20f-ebedb21f5089', -- Forecura APAC
  true
);