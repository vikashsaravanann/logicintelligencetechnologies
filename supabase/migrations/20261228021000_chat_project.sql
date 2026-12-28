-- The project that a chat has opened: one for each chat, and every later message of the project finds its way back.
alter table public.channel_chats add column if not exists project_id uuid references public.client_engagements (id) on delete set null;
create index if not exists channel_chats_project_idx on public.channel_chats (project_id) where project_id is not null;
