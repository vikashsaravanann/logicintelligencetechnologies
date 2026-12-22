-- Auto-learning for Logic Super Intelligence (opt-in only).
-- Source of consent: user_settings.prefs.improveModel ("Use my chats to improve
-- Logic Super Intelligence", off by default) — only chats sent after
-- prefs.improveAskedAt — plus single replies rated with consent
-- (logic_message_ratings.consent). Personal data is removed before insert.
-- The collector deletes a user's conversation examples once they opt out.

create table if not exists public.logic_training_examples (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('conversation', 'rating', 'teacher')),
  user_id uuid references auth.users (id) on delete cascade,
  message_id uuid unique references public.logic_messages (id) on delete cascade,
  question text not null check (char_length(question) between 1 and 4000),
  answer text not null check (char_length(answer) between 1 and 8000),
  quality smallint not null default 1 check (quality between 0 and 2),
  created_at timestamptz not null default now(),
  check (source = 'teacher' or user_id is not null)
);
create index if not exists logic_training_examples_created_idx on public.logic_training_examples (created_at desc);
create index if not exists logic_training_examples_user_idx on public.logic_training_examples (user_id) where user_id is not null;
create unique index if not exists logic_training_examples_teacher_q on public.logic_training_examples (md5(question)) where source = 'teacher';

-- Server only: RLS on with no policies (service_role bypasses RLS).
alter table public.logic_training_examples enable row level security;
revoke all on public.logic_training_examples from anon, authenticated;

-- Private bucket for trained checkpoints (never public: models trained on user chats).
insert into storage.buckets (id, name, public, file_size_limit)
values ('logic-models', 'logic-models', false, 524288000)
on conflict (id) do nothing;
