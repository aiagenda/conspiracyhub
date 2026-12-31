-- A job could strand itself for good: the scheduled run failed, a manual run then succeeded
-- and cleared the failure count, and every later claim collided with the first attempt while
-- the overdue date stayed in place. article_writer_ref sat like that from 2026-11-10 and
-- took one of the two places in every tick.

create or replace function public.claim_scraper_job(
  p_job_id uuid, p_trigger text, p_scheduled_for timestamptz,
  p_next_run_at timestamptz, p_expected_cron text
) returns jsonb language plpgsql security definer set search_path = public as $$
declare
  job public.scraper_jobs%rowtype;
  run public.scraper_runs%rowtype;
  due_at timestamptz;
  run_key text;
  current_time_utc timestamptz := clock_timestamp();
begin
  if p_trigger not in ('cron', 'manual') then raise exception 'invalid trigger'; end if;
  select * into job from public.scraper_jobs where id = p_job_id for update;
  if not found or job.schedule_cron <> p_expected_cron then return null; end if;
  if job.lease_expires_at > current_time_utc then return null; end if;
  if p_trigger = 'cron' and not job.enabled then return null; end if;

  if job.active_run_id is not null then
    update public.scraper_runs set status = 'failed', finished_at = current_time_utc,
      error_text = 'Worker lease expired; retrying with a bounded attempt count'
      where id = job.active_run_id and status = 'running';
    job.failure_count := job.failure_count + 1;
    if job.failure_count >= 3 then
      update public.scraper_jobs set active_run_id = null, lease_expires_at = null,
        failure_count = 0, retry_at = null, next_run_at = p_next_run_at where id = job.id;
      return null;
    end if;
  end if;

  due_at := coalesce(job.next_run_at, p_scheduled_for);
  if p_trigger = 'cron' and coalesce(job.retry_at, due_at) > current_time_utc then return null; end if;
  if p_trigger = 'manual' then due_at := current_time_utc; end if;
  run_key := job.id::text || ':' || p_trigger || ':' || due_at::text || ':' || (job.failure_count + 1)::text;
  insert into public.scraper_runs(job_id, trigger, status, scheduled_for, attempt, idempotency_key, schedule_snapshot)
    values(job.id, p_trigger, 'running', due_at, job.failure_count + 1, run_key, job.schedule_cron)
    on conflict (idempotency_key) where idempotency_key is not null do nothing returning * into run;
  if run.id is null then
    -- This attempt has already run and nothing holds the lease, so the occurrence is used up.
    -- Move to the next one. Returning without doing so is what blocked the job for good.
    update public.scraper_jobs set active_run_id = null, lease_expires_at = null,
      failure_count = 0, retry_at = null, next_run_at = p_next_run_at where id = job.id;
    return null;
  end if;
  update public.scraper_jobs set active_run_id = run.id,
    lease_expires_at = current_time_utc + interval '10 minutes',
    failure_count = job.failure_count,
    next_run_at = case when p_trigger = 'cron' then due_at else next_run_at end
    where id = job.id;
  return jsonb_build_object('id', run.id, 'started_at', run.started_at,
    'scheduled_for', run.scheduled_for, 'attempt', run.attempt);
end;
$$;

create or replace function public.finish_scraper_job(
  p_job_id uuid, p_run_id uuid, p_success boolean, p_next_run_at timestamptz,
  p_http_status integer, p_result jsonb, p_error text
) returns boolean language plpgsql security definer set search_path = public as $$
declare
  job public.scraper_jobs%rowtype;
  run public.scraper_runs%rowtype;
  failures integer;
  current_time_utc timestamptz := clock_timestamp();
begin
  select * into job from public.scraper_jobs where id = p_job_id for update;
  if not found or job.active_run_id is distinct from p_run_id then return false; end if;
  select * into run from public.scraper_runs where id = p_run_id;
  update public.scraper_runs set status = case when p_success then 'success' else 'failed' end,
    finished_at = current_time_utc,
    duration_ms = least(2147483647, greatest(0, extract(epoch from (current_time_utc - started_at)) * 1000))::integer,
    http_status = p_http_status, result = p_result, error_text = p_error
    where id = p_run_id;
  -- An operator may change the schedule while a worker is running. Its completion
  -- must not restore the old due time or backoff onto that new schedule.
  if job.schedule_cron is distinct from run.schedule_snapshot then
    update public.scraper_jobs set active_run_id = null, lease_expires_at = null,
      failure_count = 0, retry_at = null, next_run_at = null where id = job.id;
    return true;
  end if;
  failures := case when p_success then 0 else job.failure_count + 1 end;
  update public.scraper_jobs set active_run_id = null, lease_expires_at = null,
    failure_count = case when failures >= 3 then 0 else failures end,
    retry_at = case when not p_success and failures < 3 and run.trigger = 'cron'
      then current_time_utc + interval '5 minutes' * power(3, failures - 1) else null end,
    next_run_at = case
      -- A manual success does the overdue work, so the schedule must not do it (and pay for
      -- it) again. A manual run ahead of time leaves the scheduled one alone.
      when run.trigger = 'manual' and p_success and next_run_at <= current_time_utc then p_next_run_at
      when run.trigger = 'manual' then next_run_at
      when p_success or failures >= 3 then p_next_run_at
      else next_run_at end
    where id = job.id;
  return true;
end;
$$;

-- Whether the paid services answer. Written by the server when one refuses, read by the
-- admin console. Until now an empty OpenAI or Brave account looked like a quiet day.
create table if not exists public.provider_status (
  provider text primary key,
  ok boolean not null,
  message text,
  changed_at timestamptz not null default now()
);
alter table public.provider_status enable row level security;
revoke all on public.provider_status from anon, authenticated;
grant select, insert, update on public.provider_status to service_role;

-- Page views are recorded with the service key since release 022102a, so the last rule that
-- let visitors write can go.
drop policy if exists "page_views_insert_public" on public.page_views;
