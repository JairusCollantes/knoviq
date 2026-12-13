--Not Final some changes may occur

--Profile table
create table if not exists public.profiles (
    id uuid primary key references auth.users (id) on delete cascade,
    name text not null default '',
    handle text not null default '',
    initials text not null default '',
    bio text not null default '',
    plan text not null default 'free',
    joined_at timestamptz not null default now()
);

-- Plan values: free (default), tester, owner
-- Tester and owner roles bypass generation rate limits.

-- Older installs may still carry the old demo defaults.
alter table public.profiles alter column name set default '';
alter table public.profiles alter column handle set default '';
alter table public.profiles alter column initials set default '';
alter table public.profiles alter column bio set default '';

-- Topics table with demo data
create table if not exists public.topics (
    id text primary key,
    name text not null,
    color text not null default '#5f9de8',
    icon text not null default 'BookOpen',
    owner_id uuid references auth.users (id) on delete set null,
    created_at timestamptz not null default now()
);
-- Lessons table
create table if not exists public.lessons (
  id text primary key,
  topic_id text not null references public.topics(id) on delete cascade,
  title text not null,
  difficulty text not null default 'beginner' check (difficulty in ('beginner','intermediate','advanced')),
  introduction text not null default '',
  concepts jsonb not null default '[]'::jsonb,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  lesson_id text not null references public.lessons(id) on delete cascade,
  type text not null default 'multiple_choice' check (type in ('multiple_choice','fill_blank','matching','true_false','multiple_select')),
  question text not null,
  options jsonb,
  answer text,
  accepted_answers jsonb,
  pairs jsonb,
  metadata jsonb not null default '{}'::jsonb,
  explanation text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists questions_lesson_idx on public.questions (lesson_id);

-- Attempts
create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id text not null references public.lessons(id) on delete cascade,
  answers jsonb not null default '[]'::jsonb,
  score_pct integer not null default 0,
  correct_count integer not null default 0,
  total integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists attempts_user_idx on public.attempts (user_id, created_at desc);

create index if not exists attempts_lesson_idx on public.attempts (lesson_id);

-- Generation jobs (also enforces the one-generation-per-day quota)
create table if not exists public.generation_jobs (
    id uuid primary key default gen_random_uuid (),
    user_id uuid not null references auth.users (id) on delete cascade,
    topic_input text not null default '',
    status text not null default 'ok' check (
        status in (
            'pending',
            'ok',
            'mock',
            'error',
            'rate_limited'
        )
    ),
    error text,
    day date default ((now() at time zone 'utc')::date),
    created_at timestamptz not null default now()
);

create index if not exists generation_jobs_user_idx on public.generation_jobs (user_id, created_at desc);

-- Existing databases: add the quota column and the 'pending' status
alter table public.generation_jobs
    add column if not exists day date default ((now() at time zone 'utc')::date);

alter table public.generation_jobs
    drop constraint if exists generation_jobs_status_check;

alter table public.generation_jobs
    add constraint generation_jobs_status_check check (
        status in (
            'pending',
            'ok',
            'mock',
            'error',
            'rate_limited'
        )
    );

-- One generation per user per UTC day. `day` is nullable: setting it to null
-- refunds the slot while keeping the failed job on record (NULLs don't collide).
create unique index if not exists generation_jobs_user_day_uidx on public.generation_jobs (user_id, day);

-- Fixed-window rate limiting for API endpoints. Service-role only; see
-- consume_rate_limit below.
create table if not exists public.rate_limits (
    key text primary key,
    window_start timestamptz not null default now(),
    count integer not null default 0
);

-- Row Level Security
alter table public.profiles enable row level security;

alter table public.topics enable row level security;

alter table public.lessons enable row level security;

alter table public.questions enable row level security;

alter table public.attempts enable row level security;

alter table public.generation_jobs enable row level security;

alter table public.rate_limits enable row level security;

-- All table writes go through the service-role API. Clients only get read
-- access, so a signed-in user cannot delete their quota row, write topics,
-- lessons, or profiles directly through PostgREST.
drop policy if exists "profiles owner" on public.profiles;

drop policy if exists "profiles read" on public.profiles;

create policy "profiles read" on public.profiles for
select using (auth.uid () = id);

-- Topics/lessons are readable by their owner and for seeded (ownerless) rows.
-- Writes are service-role only.
drop policy if exists "topics read" on public.topics;

-- Seeded topics are public; generated topics belong to whoever asked for them.
create policy "topics read" on public.topics for
select using (
        owner_id is null
        or auth.uid () = owner_id
    );

drop policy if exists "topics write auth" on public.topics;

drop policy if exists "topics owner update" on public.topics;

drop policy if exists "topics owner delete" on public.topics;

drop policy if exists "lessons read" on public.lessons;

create policy "lessons read" on public.lessons for
select using (
        created_by is null
        or auth.uid () = created_by
    );

drop policy if exists "lessons write auth" on public.lessons;

drop policy if exists "lessons write own" on public.lessons;

-- Questions are only read and written through the API (service role); no
-- client-facing policy, so answer fields never reach the browser.
drop policy if exists "questions read" on public.questions;

drop policy if exists "questions write auth" on public.questions;

-- Attempts + jobs are read-only for their owner; the API writes them.
-- Attempts are scored and written by the API, so a client cannot fabricate a
-- score.
drop policy if exists "attempts owner" on public.attempts;

drop policy if exists "attempts read" on public.attempts;

create policy "attempts read" on public.attempts for
select using (auth.uid () = user_id);

drop policy if exists "jobs owner" on public.generation_jobs;

drop policy if exists "jobs read" on public.generation_jobs;

create policy "jobs read" on public.generation_jobs for
select using (auth.uid () = user_id);

-- Atomically consume one slot for p_key. Returns false when over the limit.
create or replace function public.consume_rate_limit(
    p_key text,
    p_limit integer,
    p_window_seconds integer
) returns boolean
language plpgsql security definer
set search_path = public as $$
declare
    current_count integer;
begin
    insert into public.rate_limits as limits (key, window_start, count)
    values (p_key, now(), 1)
    on conflict (key) do update
        set count = case
                when limits.window_start < now() - (p_window_seconds * interval '1 second') then 1
                else limits.count + 1
            end,
            window_start = case
                when limits.window_start < now() - (p_window_seconds * interval '1 second') then now()
                else limits.window_start
            end
    returning limits.count into current_count;

    return current_count <= p_limit;
end;
$$;

-- Only the service-role API may call the limiter.
revoke all on function public.consume_rate_limit(text, integer, integer) from public;

revoke all on function public.consume_rate_limit(text, integer, integer) from anon, authenticated;

grant execute on function public.consume_rate_limit(text, integer, integer) to service_role;

-- Create a profile row automatically when a user signs up
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer
set search_path = public as $$
begin
    insert into public.profiles (id, name, handle)
    values (
        new.id,
        coalesce(nullif(new.raw_user_meta_data->>'name', ''), split_part(new.email, '@', 1)),
        split_part(new.email, '@', 1)
    )
    on conflict (id) do nothing;
    return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
    after insert on auth.users for each row execute function public.handle_new_user();