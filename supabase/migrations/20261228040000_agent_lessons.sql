-- What the assistant has learned from finished chats: how people ask, which answer worked, which tone fits.
-- There is no text of a chat and no reference to a person here, on purpose: a lesson cannot be traced back to anybody.
create table if not exists public.agent_lessons (
  id uuid primary key default gen_random_uuid(),
  -- the number that the founder writes: "forget 12"
  number bigint generated always as identity unique,
  situation text not null check (char_length(situation) between 5 and 200),
  how_they_ask text not null check (char_length(how_they_ask) between 3 and 240),
  good_answer text not null check (char_length(good_answer) between 10 and 600),
  tone text not null default 'friendly and short' check (char_length(tone) between 3 and 80),
  language text not null default 'english' check (language in ('english', 'tamil', 'tanglish')),
  topic text not null default 'general' check (char_length(topic) between 2 and 40),
  -- 3: written by the founder or the team. 2: led to a yes, a booking or a payment. 1: others. The same lesson again: one more.
  weight integer not null default 1 check (weight between 1 and 9),
  uses integer not null default 0 check (uses >= 0),
  -- off: is not used and is not learned again
  status text not null default 'on' check (status in ('on', 'off')),
  source_day date not null default ((now() at time zone 'Asia/Kolkata')::date),
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  search tsvector generated always as (to_tsvector('pg_catalog.simple'::regconfig, situation || ' ' || how_they_ask || ' ' || topic)) stored
);
create index if not exists agent_lessons_search_idx on public.agent_lessons using gin (search);
create index if not exists agent_lessons_created_idx on public.agent_lessons (created_at desc);

alter table public.agent_lessons enable row level security;
revoke all on public.agent_lessons from public, anon, authenticated;
grant select on public.agent_lessons to authenticated;
grant all on public.agent_lessons to service_role;
drop policy if exists agent_lessons_read on public.agent_lessons;
create policy agent_lessons_read on public.agent_lessons for select to authenticated using ((select public.is_super_admin()));

-- At most three fitting lessons, and the count of their use, in one call. Two words must fit (one, if there is only one).
create or replace function public.use_agent_lessons(p_words text[], p_language text)
returns table (situation text, how_they_ask text, good_answer text, tone text, language text)
language sql volatile security invoker set search_path = '' as $$
  with fit as (
    select l.id, l.weight, l.language,
           (select count(*) from unnest(p_words[1:20]) as w where l.search @@ plainto_tsquery('pg_catalog.simple'::regconfig, w)) as same
      from public.agent_lessons l
     where l.status = 'on'
       and l.search @@ websearch_to_tsquery('pg_catalog.simple'::regconfig, array_to_string(p_words[1:20], ' or '))
  ), best as (
    select f.id from fit f
     where f.same >= least(2, cardinality(p_words))
     order by f.same * (1 + f.weight * 0.1) * (case when f.language = p_language then 1.2 else 1 end) desc, f.id
     limit 3
  )
  update public.agent_lessons l set uses = l.uses + 1, last_used_at = now()
    from best b where l.id = b.id
  returning l.situation, l.how_they_ask, l.good_answer, l.tone, l.language;
$$;
revoke all on function public.use_agent_lessons(text[], text) from public, anon, authenticated;
grant execute on function public.use_agent_lessons(text[], text) to service_role;

alter table public.channel_chats
  -- "STOP LEARNING"
  add column if not exists no_learning boolean not null default false,
  -- when the person was told; nobody is learned from before that
  add column if not exists learning_told_at timestamptz,
  add column if not exists learned_until timestamptz;
