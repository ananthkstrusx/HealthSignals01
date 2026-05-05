-- Secure ECG clinical rules access
-- 1) helper function to check medical staff roles
create or replace function public.is_medical_staff()
returns boolean
language sql
stable
security definer
set search_path to public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role in ('super_user','org_admin','physician','nurse')
  );
$$;

-- 2) tighten RLS on ecg_clinical_rules
-- ensure RLS is enabled (safe if already enabled)
alter table public.ecg_clinical_rules enable row level security;

-- Remove overly permissive policy if present
drop policy if exists "Everyone can view active clinical rules" on public.ecg_clinical_rules;

-- Create restrictive SELECT policy for medical staff only
create policy "Medical staff can view clinical rules"
  on public.ecg_clinical_rules
  for select
  using (public.is_medical_staff());

-- Optional: ensure admin manage policy is correctly constrained (idempotent)
-- Drop and recreate to use admin function so it's explicit and safe
drop policy if exists "Admins can manage clinical rules" on public.ecg_clinical_rules;
create policy "Admins can manage clinical rules"
  on public.ecg_clinical_rules
  for all
  using (public.is_admin_or_super_user())
  with check (public.is_admin_or_super_user());