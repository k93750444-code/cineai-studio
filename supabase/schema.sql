-- CineAI Studio initial schema.
-- Run in Supabase SQL Editor after creating a project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  prompt text,
  genre text,
  visual_style text,
  language text default 'English',
  status text not null default 'draft' check (status in ('draft','planning','generating','completed','failed')),
  film_plan jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.characters (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  character_key text not null,
  name text not null,
  role text,
  appearance text,
  clothing text,
  voice_description text,
  reference_asset_url text,
  created_at timestamptz not null default now(),
  unique(project_id, character_key)
);

create table if not exists public.scenes (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  scene_key text not null,
  title text not null,
  location text,
  time_of_day text,
  description text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  unique(project_id, scene_key)
);

create table if not exists public.shots (
  id uuid primary key default gen_random_uuid(),
  scene_id uuid not null references public.scenes(id) on delete cascade,
  project_id uuid not null references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  shot_number int not null,
  camera_angle text,
  camera_movement text,
  description text,
  image_prompt text,
  video_motion_prompt text,
  duration_seconds numeric(6,2) default 5,
  created_at timestamptz not null default now(),
  unique(scene_id, shot_number)
);

create table if not exists public.assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  asset_type text not null check (asset_type in ('image','video','audio','export')),
  storage_path text,
  public_url text,
  provider text,
  provider_model text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.generation_jobs (
  id uuid primary key default gen_random_uuid(),
  project_id uuid references public.projects(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  asset_type text not null check (asset_type in ('image','video','audio')),
  provider text not null,
  provider_model text not null,
  provider_request_id text,
  status text not null default 'queued' check (status in ('queued','processing','completed','failed','cancelled')),
  prompt text not null,
  input jsonb not null default '{}'::jsonb,
  output jsonb,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance integer not null default 0 check (balance >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null,
  transaction_type text not null check (transaction_type in ('purchase','reservation','settlement','refund','admin_adjustment')),
  idempotency_key text unique,
  description text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_name text not null,
  status text not null default 'inactive',
  provider_subscription_id text,
  current_period_end timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.usage_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id uuid references public.generation_jobs(id) on delete set null,
  provider text,
  model text,
  input_units numeric,
  estimated_cost numeric(12,4),
  currency text default 'USD',
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists projects_user_created_idx on public.projects(user_id, created_at desc);
create index if not exists assets_user_created_idx on public.assets(user_id, created_at desc);
create index if not exists jobs_user_created_idx on public.generation_jobs(user_id, created_at desc);
create index if not exists scenes_project_order_idx on public.scenes(project_id, sort_order);

alter table public.profiles enable row level security;
alter table public.projects enable row level security;
alter table public.characters enable row level security;
alter table public.scenes enable row level security;
alter table public.shots enable row level security;
alter table public.assets enable row level security;
alter table public.generation_jobs enable row level security;
alter table public.credit_wallets enable row level security;
alter table public.credit_transactions enable row level security;
alter table public.subscriptions enable row level security;
alter table public.usage_logs enable row level security;

create policy "profiles read own" on public.profiles for select using (auth.uid() = id);
create policy "profiles update own" on public.profiles for update using (auth.uid() = id);
create policy "profiles insert own" on public.profiles for insert with check (auth.uid() = id);

create policy "projects own all" on public.projects for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "characters own all" on public.characters for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "scenes own all" on public.scenes for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "shots own all" on public.shots for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "assets own all" on public.assets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "jobs own read" on public.generation_jobs for select using (auth.uid() = user_id);
create policy "jobs own insert" on public.generation_jobs for insert with check (auth.uid() = user_id);
create policy "wallet own read" on public.credit_wallets for select using (auth.uid() = user_id);
create policy "transactions own read" on public.credit_transactions for select using (auth.uid() = user_id);
create policy "subscriptions own read" on public.subscriptions for select using (auth.uid() = user_id);
create policy "usage own read" on public.usage_logs for select using (auth.uid() = user_id);

-- Create profile and zero-credit wallet for each new user.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)));
  insert into public.credit_wallets(user_id, balance) values (new.id, 0);
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();
