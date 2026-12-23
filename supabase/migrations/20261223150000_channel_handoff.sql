-- Customer-requested human handoff: when it was asked, answered, and how many reminders went out.
alter table public.channel_chats
  add column if not exists handoff_requested_at timestamptz,
  add column if not exists handoff_answered_at timestamptz,
  add column if not exists handoff_reminders smallint not null default 0;

create index if not exists channel_chats_handoff_open_idx
  on public.channel_chats (handoff_requested_at)
  where handoff_requested_at is not null and handoff_answered_at is null;
