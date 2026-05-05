
-- Table to store validation & QA test results per user, using non-reserved column names
create table public.validation_qa_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  created_at timestamp with time zone not null default now(),
  biomarker_type text not null,
  fitz_type text not null,
  predictions jsonb not null,
  reference_values jsonb not null, -- Renamed to avoid reserved keyword
  config jsonb,
  mae numeric,
  notes text
);

alter table public.validation_qa_results enable row level security;

-- Users can select their results only
create policy "Users can view their validation results" on public.validation_qa_results
  for select using (auth.uid() = user_id);

-- Users can insert their results only
create policy "Users can insert their validation results" on public.validation_qa_results
  for insert with check (auth.uid() = user_id);
