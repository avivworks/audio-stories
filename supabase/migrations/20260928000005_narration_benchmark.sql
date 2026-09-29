-- Narration benchmark (plan R40, U12): clips per passage and voice, listening sessions with
-- children, and ratings on the five criteria. Operator-only.

create table public.benchmark_clips (
  id uuid primary key default gen_random_uuid(),
  language text not null check (language in ('en', 'he')),
  passage_id text not null,
  provider text not null,
  voice text not null,
  model text,
  storage_path text not null,
  duration_ms integer not null,
  created_at timestamptz not null default now(),
  unique (passage_id, provider, voice, model)
);

create table public.benchmark_sessions (
  id uuid primary key default gen_random_uuid(),
  operator_id uuid not null default auth.uid() references public.parents (id),
  language text not null check (language in ('en', 'he')),
  child_age smallint check (child_age between 2 and 8),
  created_at timestamptz not null default now()
);

create table public.benchmark_ratings (
  session_id uuid not null references public.benchmark_sessions (id) on delete cascade,
  clip_id uuid not null references public.benchmark_clips (id) on delete cascade,
  naturalness smallint not null check (naturalness between 1 and 5),
  pronunciation smallint not null check (pronunciation between 1 and 5),
  followed text not null check (followed in ('yes', 'partly', 'no')),
  pleasant smallint not null check (pleasant between 1 and 5),
  names_and_dialogue smallint not null check (names_and_dialogue between 1 and 5),
  notes text not null default '',
  created_at timestamptz not null default now(),
  primary key (session_id, clip_id)
);

alter table public.benchmark_clips enable row level security;
alter table public.benchmark_sessions enable row level security;
alter table public.benchmark_ratings enable row level security;

create policy "benchmark clips operator" on public.benchmark_clips for select using (public.is_operator());
create policy "benchmark sessions operator" on public.benchmark_sessions
  for all using (public.is_operator()) with check (public.is_operator());
create policy "benchmark ratings operator" on public.benchmark_ratings
  for all using (public.is_operator()) with check (public.is_operator());

grant select on public.benchmark_clips to authenticated;
grant select, insert on public.benchmark_sessions to authenticated;
grant select, insert, update on public.benchmark_ratings to authenticated;
grant select, insert, update, delete on public.benchmark_clips, public.benchmark_sessions, public.benchmark_ratings
  to service_role;

-- Averages per language, provider and voice, for the benchmark decision.
create view public.benchmark_results with (security_invoker = true) as
select
  c.language, c.provider, c.voice, c.model,
  count(r.*) as ratings,
  round(avg(r.naturalness), 2) as naturalness,
  round(avg(r.pronunciation), 2) as pronunciation,
  -- Unrated clips (no rating row) stay null so they do not count as "no".
  round(avg(case r.followed when 'yes' then 1.0 when 'partly' then 0.5 when 'no' then 0 end), 2) as followed_share,
  round(avg(r.pleasant), 2) as pleasant,
  round(avg(r.names_and_dialogue), 2) as names_and_dialogue
from public.benchmark_clips c
left join public.benchmark_ratings r on r.clip_id = c.id
group by c.language, c.provider, c.voice, c.model;

grant select on public.benchmark_results to authenticated, service_role;

insert into storage.buckets (id, name, public) values ('benchmark-audio', 'benchmark-audio', false);

create policy "benchmark audio operator" on storage.objects
  for select using (bucket_id = 'benchmark-audio' and public.is_operator());
