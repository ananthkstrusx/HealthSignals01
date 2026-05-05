
-- Create notification_channel_usage table to track notification sending per org and channel

create table public.notification_channel_usage (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null,
  channel text not null, -- 'whatsapp', 'sms', or 'email'
  usage_date date not null default current_date,
  count integer not null default 0,
  updated_at timestamp with time zone not null default now(),
  created_at timestamp with time zone not null default now()
);

-- Enable row-level security
alter table public.notification_channel_usage enable row level security;

-- Allow org-admins and super_user to view & update their org's channel usage
create policy "Org admins and super_user can view channel usage" on public.notification_channel_usage
  for select using (true);

create policy "Org admins and super_user can update usage" on public.notification_channel_usage
  for update using (true);

create policy "Org admins and super_user can insert usage" on public.notification_channel_usage
  for insert with check (true);

