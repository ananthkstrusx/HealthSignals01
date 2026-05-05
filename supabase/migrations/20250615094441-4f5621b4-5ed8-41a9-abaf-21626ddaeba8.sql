
-- Create a public bucket for storing logos, if not already present
insert into storage.buckets (id, name, public)
values ('forecura-logos', 'forecura-logos', true)
on conflict (id) do nothing;

-- Create a table to reference current logo, if not present
create table if not exists public.site_branding (
  id uuid primary key default gen_random_uuid(),
  logo_url text not null,
  uploaded_at timestamp with time zone default now()
);

-- Policy: Allow authenticated users to select/insert branding
alter table public.site_branding enable row level security;

create policy "Authenticated can read logo" on public.site_branding for select
  using (true);

create policy "Authenticated can insert logo" on public.site_branding for insert
  with check (true);
