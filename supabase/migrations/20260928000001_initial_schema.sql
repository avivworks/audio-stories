-- Initial schema for the audio story MVP (docs/DATA_MODEL.md).

create table public.parents (
  id uuid primary key references auth.users (id) on delete cascade,
  is_operator boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.consents (
  id bigint generated always as identity primary key,
  parent_id uuid not null references public.parents (id) on delete cascade,
  providers text[] not null,
  accepted_at timestamptz not null default now()
);

create table public.family_tags (
  parent_id uuid not null references public.parents (id) on delete cascade,
  tag text not null check (tag in ('existing_device_user', 'cohort_english', 'cohort_hebrew')),
  created_at timestamptz not null default now(),
  primary key (parent_id, tag)
);

create table public.child_profiles (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.parents (id) on delete cascade,
  nickname text not null check (length(trim(nickname)) between 1 and 40),
  age_years smallint not null check (age_years between 3 and 6),
  preferences text not null default '',
  created_at timestamptz not null default now()
);

create table public.stories (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references public.parents (id) on delete cascade,
  -- Null only for baseline stories, which belong to the operator and are added to libraries by link.
  child_profile_id uuid references public.child_profiles (id) on delete cascade,
  is_baseline boolean not null default false,
  published_version_id uuid,
  removed_at timestamptz,
  created_at timestamptz not null default now(),
  check (is_baseline = (child_profile_id is null))
);

create table public.story_versions (
  id uuid primary key default gen_random_uuid(),
  story_id uuid not null references public.stories (id) on delete cascade,
  version_number integer not null,
  state text not null default 'generating' check (
    state in ('generating', 'failed', 'in_review', 'discarded', 'approved', 'narrating',
              'narration_failed', 'published', 'removed')
  ),
  shape text not null check (shape in ('linear', 'shape1', 'shape2', 'shape3')),
  language text not null check (language in ('en', 'he')),
  -- Parent inputs used to generate this version (world, characters, preferences, rules, note).
  inputs jsonb not null default '{}'::jsonb,
  -- The story document (schema v1); null until generation succeeds.
  document jsonb,
  failure jsonb,
  -- Slots in play order with audio paths and durations, written at publish.
  manifest jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (story_id, version_number)
);

alter table public.stories
  add constraint stories_published_version_fk
  foreign key (published_version_id) references public.story_versions (id) on delete set null;

create table public.library_entries (
  child_profile_id uuid not null references public.child_profiles (id) on delete cascade,
  story_id uuid not null references public.stories (id) on delete cascade,
  added_at timestamptz not null default now(),
  primary key (child_profile_id, story_id)
);

create table public.narration_assets (
  version_id uuid not null references public.story_versions (id) on delete cascade,
  slot_key text not null,
  source text not null check (source in ('generated', 'uploaded')),
  status text not null default 'pending' check (status in ('pending', 'ready', 'failed')),
  storage_path text,
  duration_ms integer,
  error text,
  updated_at timestamptz not null default now(),
  primary key (version_id, slot_key)
);

-- Exactly two job kinds; this is not a general job framework (plan KTD5).
create table public.jobs (
  id bigint generated always as identity primary key,
  kind text not null check (kind in ('generate_version', 'narrate_clip')),
  version_id uuid not null references public.story_versions (id) on delete cascade,
  slot_key text,
  state text not null default 'queued' check (state in ('queued', 'running', 'succeeded', 'failed')),
  attempts integer not null default 0,
  max_attempts integer not null default 4,
  run_after timestamptz not null default now(),
  locked_until timestamptz,
  last_error text,
  created_at timestamptz not null default now(),
  check ((kind = 'narrate_clip') = (slot_key is not null))
);

create index jobs_ready_idx on public.jobs (run_after) where state in ('queued', 'running');

-- Append-only pilot events: structural references only, never story text (plan R37, KTD11).
create table public.pilot_events (
  id bigint generated always as identity primary key,
  parent_id uuid not null default auth.uid() references public.parents (id) on delete cascade,
  child_profile_id uuid references public.child_profiles (id) on delete set null,
  story_id uuid references public.stories (id) on delete set null,
  version_id uuid references public.story_versions (id) on delete set null,
  event_type text not null,
  properties jsonb not null default '{}'::jsonb,
  occurred_at timestamptz not null default now()
);

-- A parent row is created for every auth user; invites create auth users.
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.parents (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Claims one ready job, or one whose lease expired after a crash (plan KTD5).
create function public.claim_job(lease_seconds integer default 300) returns setof public.jobs
language sql as $$
  update public.jobs
  set state = 'running',
      attempts = attempts + 1,
      locked_until = now() + make_interval(secs => lease_seconds)
  where id = (
    select id from public.jobs
    where (state = 'queued' and run_after <= now())
       or (state = 'running' and locked_until < now())
    order by run_after
    limit 1
    for update skip locked
  )
  returning *;
$$;
