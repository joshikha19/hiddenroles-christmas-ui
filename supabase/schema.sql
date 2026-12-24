-- HiddenRoles by Westrel — Supabase Schema
-- Shares the same Supabase Auth project as westrel.tech / CarryOn by Westrel.

create table if not exists public.user_entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product text not null,              -- 'hiddenroles' | 'carryon'
  plan text not null,                 -- 'weekly_sprint' | 'monthly_pro' | 'lifetime_pass'
  status text not null default 'inactive', -- 'active' | 'cancelled' | 'expired' | 'inactive'
  expires_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (user_id, product)
);

alter table public.user_entitlements enable row level security;

drop policy if exists "Users can read own entitlements" on public.user_entitlements;
create policy "Users can read own entitlements"
  on public.user_entitlements
  for select
  using (auth.uid() = user_id);

-- Normalized public job cache (optional Postgres mirror of public/jobs.json)
create table if not exists public.hidden_roles_jobs (
  id text primary key,
  company text not null,
  company_type text not null default 'Mid-Market',
  tier text not null default 'standard', -- 'standard' | 'elite'
  track text,                            -- 'big_tech' | 'ai_labs' | 'quant' | 'ib_finance'
  title text not null,
  location text not null,
  region text not null default 'Other',
  is_remote boolean not null default false,
  is_us boolean not null default false,
  department text not null default 'General',
  apply_url text not null,
  posted_at timestamptz not null,
  salary_text text,
  updated_at timestamptz not null default now()
);

alter table public.hidden_roles_jobs enable row level security;

drop policy if exists "Public can read US jobs" on public.hidden_roles_jobs;
create policy "Public can read US jobs"
  on public.hidden_roles_jobs
  for select
  using (true);
