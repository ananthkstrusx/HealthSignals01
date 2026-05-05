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
      and role in ('super_user','org_admin','medical_provider')
  );
$$;

-- 2) tighten RLS on ecg_clinical_rules
alter table public.ecg_clinical_rules enable row level security;

-- Drop any existing SELECT policies to prevent permissive access
do $$
declare p record;
begin
  for p in (
    select policyname from pg_policies
    where schemaname='public' and tablename='ecg_clinical_rules' and cmd='SELECT'
  ) loop
    execute format('drop policy if exists %I on public.ecg_clinical_rules', p.policyname);
  end loop;
end $$;

-- Recreate restrictive SELECT policy for medical staff only
create policy "Medical staff can view clinical rules"
  on public.ecg_clinical_rules
  for select
  using (public.is_medical_staff());

-- Ensure admin management policy is constrained correctly
drop policy if exists "Admins can manage clinical rules" on public.ecg_clinical_rules;
create policy "Admins can manage clinical rules"
  on public.ecg_clinical_rules
  for all
  using (public.is_admin_or_super_user())
  with check (public.is_admin_or_super_user());