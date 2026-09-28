-- Pilot metrics per demand question (plan R39): category, personalization, approval, branching.
-- Views run with the caller's rights (security_invoker), so only operators, who can read events and
-- tags, get rows back.

create view public.pilot_family_cohorts with (security_invoker = true) as
select
  p.id as parent_id,
  case
    when exists (select 1 from public.family_tags t where t.parent_id = p.id and t.tag = 'cohort_english') then 'english'
    when exists (select 1 from public.family_tags t where t.parent_id = p.id and t.tag = 'cohort_hebrew') then 'hebrew'
    else 'untagged'
  end as cohort,
  exists (select 1 from public.family_tags t where t.parent_id = p.id and t.tag = 'existing_device_user')
    as existing_device_user
from public.parents p
where not p.is_operator;

create view public.pilot_metrics with (security_invoker = true) as
with events as (
  select e.*, c.cohort, c.existing_device_user,
         coalesce((e.properties ->> 'baseline')::boolean, false) as baseline,
         e.properties ->> 'shape' as shape
  from public.pilot_events e
  join public.pilot_family_cohorts c on c.parent_id = e.parent_id
),
-- Plays per child and story, for replay counts.
plays as (
  select cohort, existing_device_user, child_profile_id, story_id, baseline, shape,
         count(*) filter (where event_type = 'play_started') as started,
         count(distinct properties ->> 'path') filter (where event_type = 'play_completed') as distinct_paths
  from events
  where event_type in ('play_started', 'play_completed')
  group by cohort, existing_device_user, child_profile_id, story_id, baseline, shape
),
rows as (
  -- Category: interest in listening at all, including non-personalized baseline stories.
  select 'category' as question, 'child_mode_sessions' as metric, cohort, existing_device_user, count(*)::numeric as value
    from events where event_type = 'child_mode_entered' group by cohort, existing_device_user
  union all
  select 'category', 'children_listening', cohort, existing_device_user, count(distinct child_profile_id)
    from events where event_type = 'play_started' group by cohort, existing_device_user
  union all
  select 'category', 'baseline_plays_completed', cohort, existing_device_user, count(*)
    from events where event_type = 'play_completed' and baseline group by cohort, existing_device_user
  -- Personalization: generated stories compared with baseline stories.
  union all
  select 'personalization', 'generated_plays_completed', cohort, existing_device_user, count(*)
    from events where event_type = 'play_completed' and not baseline group by cohort, existing_device_user
  union all
  select 'personalization', 'generated_replays', cohort, existing_device_user, sum(greatest(started - 1, 0))
    from plays where not baseline group by cohort, existing_device_user
  union all
  select 'personalization', 'baseline_replays', cohort, existing_device_user, sum(greatest(started - 1, 0))
    from plays where baseline group by cohort, existing_device_user
  -- Approval: how parents use the review step.
  union all
  select 'approval', 'approvals', cohort, existing_device_user, count(*)
    from events where event_type = 'approved' group by cohort, existing_device_user
  union all
  select 'approval', 'median_review_seconds', cohort, existing_device_user,
         round((percentile_cont(0.5) within group (order by (properties ->> 'reviewMs')::numeric) / 1000)::numeric, 1)
    from events where event_type = 'approved' and properties ? 'reviewMs' and properties ->> 'reviewMs' is not null
    group by cohort, existing_device_user
  union all
  select 'approval', 'edits', cohort, existing_device_user, count(*)
    from events where event_type = 'segment_edited' group by cohort, existing_device_user
  union all
  select 'approval', 'regenerations', cohort, existing_device_user, count(*)
    from events where event_type = 'regenerated' group by cohort, existing_device_user
  union all
  select 'approval', 'discards', cohort, existing_device_user, count(*)
    from events where event_type = 'discarded' group by cohort, existing_device_user
  union all
  select 'approval', 'quick_approve_taps', cohort, existing_device_user, count(*)
    from events where event_type = 'quick_approve_tapped' group by cohort, existing_device_user
  union all
  select 'approval', 'parents_tapping_quick_approve', cohort, existing_device_user, count(distinct parent_id)
    from events where event_type = 'quick_approve_tapped' group by cohort, existing_device_user
  -- Branching: linear control compared with branching shapes.
  union all
  select 'branching', 'linear_plays_completed', cohort, existing_device_user, count(*)
    from events where event_type = 'play_completed' and shape = 'linear' group by cohort, existing_device_user
  union all
  select 'branching', 'branching_plays_completed', cohort, existing_device_user, count(*)
    from events where event_type = 'play_completed' and shape <> 'linear' group by cohort, existing_device_user
  union all
  select 'branching', 'linear_replays', cohort, existing_device_user, sum(greatest(started - 1, 0))
    from plays where shape = 'linear' group by cohort, existing_device_user
  union all
  select 'branching', 'branching_replays', cohort, existing_device_user, sum(greatest(started - 1, 0))
    from plays where shape <> 'linear' group by cohort, existing_device_user
  union all
  select 'branching', 'different_path_replays', cohort, existing_device_user, sum(greatest(distinct_paths - 1, 0))
    from plays where shape <> 'linear' group by cohort, existing_device_user
  union all
  select 'branching', 'unanswered_prompts', cohort, existing_device_user, count(*)
    from events where event_type = 'prompt_unanswered' group by cohort, existing_device_user
  union all
  select 'branching', 'median_seconds_to_choose', cohort, existing_device_user,
         round((percentile_cont(0.5) within group (order by (properties ->> 'ms')::numeric) / 1000)::numeric, 1)
    from events where event_type in ('pick_made', 'choice_made') group by cohort, existing_device_user
)
select * from rows;

grant select on public.pilot_family_cohorts, public.pilot_metrics to authenticated, service_role;
