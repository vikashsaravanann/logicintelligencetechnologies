-- One Google account connected by the founder from Admin: used to create
-- Google Meet links for consultations and to read Search Console.
-- The refresh token is stored encrypted (AES-256-GCM, app key). Server only.
create table if not exists public.google_connections (
  id text primary key default 'primary' check (id = 'primary'),
  email text not null,
  refresh_token_enc text not null,
  scopes text not null default '',
  connected_by uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.google_connections enable row level security;
revoke all on public.google_connections from anon, authenticated;
