-- Row-level security: every parent sees only their own data; published baseline stories are
-- readable by every parent; jobs are server-only (plan KTD9).

create function public.is_operator() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce((select is_operator from public.parents where id = auth.uid()), false);
$$;

-- Whether the signed-in parent may read a specific version: any version of their own story, or the
-- published version of a baseline story.
create function public.can_read_version(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.story_versions v join public.stories s on s.id = v.story_id
    where v.id = target
      and (s.parent_id = auth.uid() or (s.is_baseline and s.published_version_id = v.id))
  );
$$;

create function public.owns_story(target uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.stories s where s.id = target and s.parent_id = auth.uid());
$$;

alter table public.parents enable row level security;
alter table public.consents enable row level security;
alter table public.family_tags enable row level security;
alter table public.child_profiles enable row level security;
alter table public.stories enable row level security;
alter table public.story_versions enable row level security;
alter table public.library_entries enable row level security;
alter table public.narration_assets enable row level security;
alter table public.jobs enable row level security;
alter table public.pilot_events enable row level security;

create policy "parents read self, operators read all" on public.parents
  for select using (id = auth.uid() or public.is_operator());

create policy "consents own" on public.consents
  for all using (parent_id = auth.uid()) with check (parent_id = auth.uid());

create policy "family tags operator only" on public.family_tags
  for all using (public.is_operator()) with check (public.is_operator());

create policy "child profiles own" on public.child_profiles
  for all using (parent_id = auth.uid()) with check (parent_id = auth.uid());

-- Checks the row's own columns so a freshly inserted story can be returned by the same statement.
create policy "stories readable" on public.stories
  for select using (parent_id = auth.uid() or (is_baseline and published_version_id is not null));
create policy "stories insert own" on public.stories
  for insert with check (
    parent_id = auth.uid()
    and (is_baseline = public.is_operator() or not is_baseline)
    and (child_profile_id is null or exists (
      select 1 from public.child_profiles c where c.id = child_profile_id and c.parent_id = auth.uid()))
  );
create policy "stories update own" on public.stories
  for update using (parent_id = auth.uid()) with check (parent_id = auth.uid());
create policy "stories delete own" on public.stories
  for delete using (parent_id = auth.uid());

-- Parents read versions of their own stories, and only the published version of a baseline story.
create policy "story versions readable" on public.story_versions
  for select using (
    exists (
      select 1 from public.stories s
      where s.id = story_id
        and (s.parent_id = auth.uid() or (s.is_baseline and s.published_version_id = story_versions.id))
    )
  );
create policy "story versions insert own" on public.story_versions
  for insert with check (public.owns_story(story_id));
create policy "story versions update own" on public.story_versions
  for update using (public.owns_story(story_id)) with check (public.owns_story(story_id));

create policy "library entries own" on public.library_entries
  for all using (
    exists (select 1 from public.child_profiles c where c.id = child_profile_id and c.parent_id = auth.uid()))
  with check (
    exists (select 1 from public.child_profiles c where c.id = child_profile_id and c.parent_id = auth.uid())
    and exists (select 1 from public.stories s
                where s.id = story_id and s.is_baseline and s.published_version_id is not null)
  );

-- Narration assets are written by the server; parents read those of versions they can read.
create policy "narration assets readable" on public.narration_assets
  for select using (public.can_read_version(version_id));

-- jobs: no policies, so only the service role can touch them.

create policy "pilot events insert own" on public.pilot_events
  for insert with check (parent_id = auth.uid());
create policy "pilot events operator read" on public.pilot_events
  for select using (public.is_operator());

-- Private audio bucket; objects live at stories/{story_id}/versions/{version_id}/{slot}.mp3.
insert into storage.buckets (id, name, public) values ('story-audio', 'story-audio', false);

create policy "story audio readable" on storage.objects
  for select using (
    bucket_id = 'story-audio'
    and (storage.foldername(name))[1] = 'stories'
    and (storage.foldername(name))[3] = 'versions'
    and public.can_read_version(((storage.foldername(name))[4])::uuid)
  );

-- Table privileges are explicit: signed-in parents get access subject to the policies above, the
-- server's service role gets full access, and anonymous visitors get none.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
grant select on public.parents to authenticated;
grant select, insert on public.consents to authenticated;
grant select, insert, update, delete on public.family_tags to authenticated;
grant select, insert, update, delete on public.child_profiles to authenticated;
grant select, insert, update, delete on public.stories to authenticated;
grant select, insert, update on public.story_versions to authenticated;
grant select, insert, delete on public.library_entries to authenticated;
grant select on public.narration_assets to authenticated;
grant select, insert on public.pilot_events to authenticated;
grant execute on function public.claim_job(integer) to service_role;
revoke execute on function public.claim_job(integer) from public, anon, authenticated;
