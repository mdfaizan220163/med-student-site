-- Run in Supabase SQL Editor.
create table if not exists public.autism_survey_responses (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  answer text null,
  answers jsonb not null,
  has_case_history boolean not null default false,
  case_history text null check (char_length(case_history) <= 5000),
  consent boolean not null check (consent = true),
  created_at timestamptz not null default now()
);

-- Migrate an earlier version of this table safely.
alter table public.autism_survey_responses
  add column if not exists email text;

alter table public.autism_survey_responses
  alter column answer drop not null;

alter table public.autism_survey_responses
  add column if not exists answers jsonb;

alter table public.autism_survey_responses
  drop constraint if exists autism_survey_responses_answer_check;

-- New submissions are validated by the server and always include email.
alter table public.autism_survey_responses enable row level security;

-- No public SELECT/UPDATE/DELETE policies are created.
-- Server inserts use SUPABASE_SERVICE_ROLE_KEY, which must stay server-side.


-- Allow anonymous survey submissions through the publishable/anon key.
-- INSERT only: submitted responses cannot be read publicly.
drop policy if exists "Allow survey submissions" on public.autism_survey_responses;
create policy "Allow survey submissions"
on public.autism_survey_responses
for insert
to anon, authenticated
with check (email is not null and length(trim(email)) > 3 and consent = true and answers is not null);
