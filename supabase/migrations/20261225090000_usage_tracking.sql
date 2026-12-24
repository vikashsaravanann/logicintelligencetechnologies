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
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_input integer := greatest(coalesce(p_input, 0), 0);
  v_cached integer := least(greatest(coalesce(p_cached, 0), 0), greatest(coalesce(p_input, 0), 0));
  v_output integer := greatest(coalesce(p_output, 0), 0);
  v_cost bigint;
begin
  select ceil(((v_input - v_cached)::numeric * c.retail_input_paise_1m + v_cached::numeric * c.retail_cached_paise_1m
               + v_output::numeric * c.retail_output_paise_1m) / 1000000)
    into v_cost from public.api_rate_cards c where c.id = p_rate_card and c.active;
  insert into public.api_usage_logs (user_id, api_key_id, source, model, endpoint, input_tokens, cached_tokens, output_tokens, cost_paise, latency_ms, status_code)
  values (p_user, p_api_key, p_source, p_model, p_endpoint, v_input, v_cached, v_output, coalesce(v_cost, 0), greatest(coalesce(p_latency_ms, 0), 0), p_status);
  if p_api_key is not null then
    update public.logic_api_keys
       set requests = requests + case when p_status < 400 then 1 else 0 end, last_used_at = now()
     where id = p_api_key and revoked_at is null;
  end if;
end $$;
revoke all on function public.logic_record_usage(uuid, uuid, text, text, text, text, integer, integer, integer, integer, integer) from public, anon, authenticated;
grant execute on function public.logic_record_usage(uuid, uuid, text, text, text, text, integer, integer, integer, integer, integer) to service_role;
