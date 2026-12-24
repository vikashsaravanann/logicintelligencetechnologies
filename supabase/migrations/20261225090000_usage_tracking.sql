-- Every request to Logic Super Intelligence is recorded once: prompt, cached and reply tokens, cost at the API price,
-- speed and result. The key's request counter is raised in the same step, so parallel requests are never lost.
alter table public.api_usage_logs
  add column if not exists cached_tokens integer not null default 0 check (cached_tokens >= 0),
  add column if not exists cost_paise integer not null default 0 check (cost_paise >= 0);
create index if not exists api_usage_logs_created_idx on public.api_usage_logs (created_at desc);
create index if not exists api_usage_logs_key_created_idx on public.api_usage_logs (api_key_id, created_at desc) where api_key_id is not null;

create or replace function public.logic_record_usage(
  p_user uuid, p_api_key uuid, p_source text, p_model text, p_rate_card text, p_endpoint text,
  p_input integer, p_cached integer, p_output integer, p_latency_ms integer, p_status integer
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_input integer := greatest(coalesce(p_input, 0), 0);
  v_cached integer := least(greatest(coalesce(p_cached, 0), 0), greatest(coalesce(p_input, 0), 0));
  v_output integer := greatest(coalesce(p_output, 0), 0);
  v_cost bigint;
  v_day bigint;
  v_key_hour bigint;
begin
  select ceil(((v_input - v_cached)::numeric * c.retail_input_paise_1m + v_cached::numeric * c.retail_cached_paise_1m
               + v_output::numeric * c.retail_output_paise_1m) / 1000000)
    into v_cost from public.api_rate_cards c where c.id = p_rate_card and c.active;
  insert into public.api_usage_logs (user_id, api_key_id, source, model, endpoint, input_tokens, cached_tokens, output_tokens, cost_paise, latency_ms, status_code)
  values (p_user, p_api_key, p_source, p_model, p_endpoint, v_input, v_cached, v_output, coalesce(v_cost, 0), greatest(coalesce(p_latency_ms, 0), 0), p_status);
  -- What the founder's alert needs: today's total at API prices, and this key's tokens in the last hour.
  select coalesce(sum(cost_paise), 0) into v_day from public.api_usage_logs
   where created_at >= (date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata');
  if p_api_key is not null then
    select coalesce(sum(input_tokens + output_tokens), 0) into v_key_hour from public.api_usage_logs
     where api_key_id = p_api_key and created_at >= now() - interval '1 hour';
    update public.logic_api_keys
       set requests = requests + case when p_status < 400 then 1 else 0 end, last_used_at = now()
     where id = p_api_key and revoked_at is null;
  end if;
  return jsonb_build_object('cost', coalesce(v_cost, 0), 'day_cost', v_day, 'tokens', v_input + v_output, 'key_hour_tokens', coalesce(v_key_hour, 0));
end $$;
revoke all on function public.logic_record_usage(uuid, uuid, text, text, text, text, integer, integer, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.logic_record_usage(uuid, uuid, text, text, text, text, integer, integer, integer, integer, integer) to service_role;

-- When each scheduled job last ran. GitHub starts the schedule late and irregularly, so a job runs when enough time has
-- passed since its last run, and never because of the minute on the clock.
create table if not exists public.job_runs (
  name text primary key,
  started_at timestamptz not null,
  finished_at timestamptz,
  ok boolean,
  detail text
);
alter table public.job_runs enable row level security;
revoke all on public.job_runs from public, anon, authenticated;
grant select, insert, update on public.job_runs to service_role;

-- True for exactly one caller when the job is due.
create or replace function public.claim_job(p_name text, p_gap_minutes integer) returns boolean
language sql security definer set search_path = '' as $$
  with claimed as (
    insert into public.job_runs as j (name, started_at) values (p_name, now())
    on conflict (name) do update set started_at = now(), finished_at = null, ok = null, detail = null
      where j.started_at <= now() - make_interval(mins => p_gap_minutes)
    returning 1)
  select exists (select 1 from claimed);
$$;
revoke all on function public.claim_job(text, integer) from public, anon, authenticated;
grant execute on function public.claim_job(text, integer) to service_role;

-- The company's registration record is read by the server only. Visitors and signed-in customers have no reason to read it.
drop policy if exists company_credentials_anon_select on public.company_credentials;
drop policy if exists company_credentials_staff_select on public.company_credentials;
revoke all on public.company_credentials from anon;

-- A chat that needs a person can be given to one team member.
alter table public.channel_chats
  add column if not exists assigned_to uuid references auth.users(id) on delete set null,
  add column if not exists assigned_at timestamptz;
create index if not exists channel_chats_assigned_to_idx on public.channel_chats (assigned_to) where assigned_to is not null;
