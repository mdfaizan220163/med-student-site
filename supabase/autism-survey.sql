-- Run this SQL in the Supabase SQL Editor.
-- Creates the response table and supports all 15 questionnaire answers.
create table if not exists public.autism_survey_responses (
  id uuid primary key default gen_random_uuid(),
  answer text null,
  answers jsonb not null,
  has_case_history boolean not null default false,
  case_history text null check (char_length(case_history) <= 5000),
  consent boolean not null check (consent = true),
  created_at timestamptz not null default now()
);

-- Safe migration for projects where the earlier one-question table already exists.
alter table public.autism_survey_responses
  alter column answer drop not null;

alter table public.autism_survey_responses
  add column if not exists answers jsonb;

alter table public.autism_survey_responses
  drop constraint if exists autism_survey_responses_answer_check;

alter table public.autism_survey_responses enable row level security;

-- No public SELECT/UPDATE/DELETE policies are created.
-- Submissions are inserted by the server using SUPABASE_SERVICE_ROLE_KEY.
