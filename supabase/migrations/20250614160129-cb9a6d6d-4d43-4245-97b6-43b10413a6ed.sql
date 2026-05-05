
-- Table to persist spectral analysis results for each user scan
create table public.spectral_extraction_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  scan_date timestamp with time zone not null default now(),
  hemoglobin numeric,
  hba1c numeric,
  cholesterol numeric,
  bilirubin numeric,
  hrv numeric,
  fitz_type text,
  od_red jsonb,
  od_green jsonb,
  od_blue jsonb,
  od_yellow jsonb,
  fs integer,
  created_at timestamp with time zone not null default now()
);

-- Enable Row Level Security
alter table public.spectral_extraction_results enable row level security;

-- Allow logged in users to view/insert their own extraction results
create policy "Users can view their own spectral results" on public.spectral_extraction_results
  for select using (auth.uid() = user_id);

create policy "Users can insert their own spectral results" on public.spectral_extraction_results
  for insert with check (auth.uid() = user_id);
