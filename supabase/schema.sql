-- SASLab Careers: run this once in Supabase > SQL Editor > New query > Run

create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  role text not null,
  full_name text not null,
  email text not null,
  phone text not null,
  college text not null,
  year_of_study text,
  city text,
  linkedin text,
  start_date date,
  duration text,
  hours_per_week text,
  why_saslab text,
  extra jsonb not null default '{}'::jsonb,
  resume_path text not null,
  status text not null default 'New',
  notes text
);

-- Address (all required on the form). Safe to run again if you already ran this file.
alter table public.applications add column if not exists apartment_no text;
alter table public.applications add column if not exists apartment_name text;
alter table public.applications add column if not exists road text;
alter table public.applications add column if not exists landmark text;
alter table public.applications add column if not exists district text;
alter table public.applications add column if not exists state text;

-- Google sign-in for applicants: link each application to the Google account,
-- and allow only one application per role per account.
alter table public.applications add column if not exists user_id uuid;
create unique index if not exists applications_user_role_uniq
  on public.applications (user_id, role) where user_id is not null;

create index if not exists applications_role_idx on public.applications (role);
create index if not exists applications_status_idx on public.applications (status);
create index if not exists applications_created_idx on public.applications (created_at desc);

-- Lock the table: no public access at all. The website talks to it only
-- from the server with the service role key, after checking the admin login.
alter table public.applications enable row level security;

-- Only the server (service_role) may use the table through the API.
grant all on public.applications to service_role;
revoke all on public.applications from anon, authenticated;

-- Private bucket for resumes (PDF only, max 4 MB)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resumes', 'resumes', false, 4194304, array['application/pdf'])
on conflict (id) do nothing;
