-- LIT's own failure log: Vercel Hobby keeps runtime logs for one hour only.
create table if not exists public.app_errors (
  id bigint generated always as identity primary key,
  area text not null,
  message text not null,
  created_at timestamptz not null default now()
);
create index if not exists app_errors_created_idx on public.app_errors (created_at desc);
alter table public.app_errors enable row level security;
-- No policies: only the service role (server code) can read or write.
