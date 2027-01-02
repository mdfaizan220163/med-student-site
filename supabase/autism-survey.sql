-- Run this SQL in the Supabase SQL Editor.
create table if not exists public.autism_survey_responses (
  id uuid primary key default gen_random_uuid(),
  answer text not null check (answer in (
    'Wait until age 3',
    'Screen, check hearing and refer for developmental assessment',
    'Reassure the mother',
    'Start medication'
  )),
  has_case_history boolean not null default false,
  case_history text null check (char_length(case_history) <= 5000),
  consent boolean not null check (consent = true),
  created_at timestamptz not null default now()
);

alter table public.autism_survey_responses enable row level security;

-- No public SELECT/UPDATE/DELETE policies are created.
-- Submissions are inserted by the server using SUPABASE_SERVICE_ROLE_KEY.
