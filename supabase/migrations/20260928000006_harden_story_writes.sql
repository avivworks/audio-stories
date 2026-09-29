-- Limits what a signed-in parent can write to stories and story versions, and makes publishing one
-- transaction. Before this, the table-wide grants let a parent use the REST API directly to mark a
-- story as a baseline (reaching every family) or to set a version's state or manifest, skipping
-- review, approval and narration.

-- Parents may create stories and hide them; the published pointer is set only by publish_version.
revoke insert, update on public.stories from authenticated;
grant insert (parent_id, child_profile_id, is_baseline) on public.stories to authenticated;
grant update (removed_at) on public.stories to authenticated;

-- Parents may add drafts and move drafts through review; the manifest and failure are server-only.
revoke insert, update on public.story_versions from authenticated;
grant insert (story_id, version_number, state, shape, language, inputs, document)
  on public.story_versions to authenticated;
grant update (state, document, inputs, updated_at) on public.story_versions to authenticated;

-- The parent's side of the version lifecycle (src/domain/story/lifecycle.ts): new versions start as
-- drafts, and only a draft's own moves (edit, regenerate, discard, approve) or a failed generation's
-- retry are allowed. Narration and publishing run on the server's service role.
create function public.guard_parent_version_write() returns trigger
language plpgsql set search_path = '' as $$
begin
  if current_user <> 'authenticated' then
    return new;
  end if;
  if tg_op = 'INSERT' then
    if new.state not in ('generating', 'in_review') then
      raise exception 'A new version must start as generating or in_review' using errcode = '42501';
    end if;
    return new;
  end if;
  if (old.state, new.state) not in (
    ('in_review', 'in_review'), ('in_review', 'generating'), ('in_review', 'discarded'),
    ('in_review', 'approved'), ('failed', 'generating')
  ) then
    raise exception 'Cannot move a version from % to %', old.state, new.state using errcode = '42501';
  end if;
  if old.state <> 'in_review'
     and (new.document is distinct from old.document or new.inputs is distinct from old.inputs) then
    raise exception 'Only a version in review can be edited' using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger guard_parent_version_write
  before insert or update on public.story_versions
  for each row execute function public.guard_parent_version_write();

-- Marks a narrating version published and points its story at it, in one transaction. Returns false
-- when the version is no longer narrating (a duplicate or stale job), and changes nothing.
create function public.publish_version(target uuid, new_manifest jsonb) returns boolean
language plpgsql set search_path = '' as $$
declare
  target_story uuid;
begin
  update public.story_versions
  set state = 'published', manifest = new_manifest, updated_at = now()
  where id = target and state = 'narrating'
  returning story_id into target_story;
  if target_story is null then
    return false;
  end if;
  update public.stories set published_version_id = target, removed_at = null where id = target_story;
  return true;
end;
$$;

revoke execute on function public.publish_version(uuid, jsonb) from public, anon, authenticated;
grant execute on function public.publish_version(uuid, jsonb) to service_role;
