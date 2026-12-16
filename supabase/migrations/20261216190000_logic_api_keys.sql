-- Logic API keys ("Logic console"): people create keys in Settings › API keys and call
-- POST /api/v1/chat with them. Only a SHA-256 hash is stored; the key is shown once.
create table if not exists public.logic_api_keys (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60),
  key_hash text not null unique,
  prefix text not null,
  last4 text not null,
  requests bigint not null default 0,
  created_at timestamptz not null default now(),
  last_used_at timestamptz,
  revoked_at timestamptz
);
create index if not exists logic_api_keys_user_idx on public.logic_api_keys(user_id);
alter table public.logic_api_keys enable row level security;
drop policy if exists "logic_api_keys owner read" on public.logic_api_keys;
create policy "logic_api_keys owner read" on public.logic_api_keys for select using (auth.uid() = user_id);
-- Writes happen only through the server (service role), which hashes keys and enforces per-plan limits.
