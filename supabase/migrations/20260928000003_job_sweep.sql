-- One-minute sweep that calls the job runner route, so retries and missed triggers still run
-- (plan KTD5). The route URL and secret live in Supabase Vault as `job_runner_url` and
-- `job_runner_secret`; when either is missing (local development) the sweep does nothing.

create extension if not exists pg_cron;
create extension if not exists pg_net;

create function public.trigger_job_sweep() returns void
language plpgsql security definer set search_path = '' as $$
declare
  runner_url text;
  runner_secret text;
begin
  select decrypted_secret into runner_url from vault.decrypted_secrets where name = 'job_runner_url';
  select decrypted_secret into runner_secret from vault.decrypted_secrets where name = 'job_runner_secret';
  if runner_url is null or runner_secret is null then
    return;
  end if;
  if not exists (
    select 1 from public.jobs
    where (state = 'queued' and run_after <= now()) or (state = 'running' and locked_until < now())
  ) then
    return;
  end if;
  perform net.http_post(
    url := runner_url,
    headers := jsonb_build_object('Authorization', 'Bearer ' || runner_secret, 'Content-Type', 'application/json'),
    body := '{}'::jsonb
  );
end;
$$;

revoke execute on function public.trigger_job_sweep() from public, anon, authenticated;

select cron.schedule('job-sweep', '* * * * *', 'select public.trigger_job_sweep()');
