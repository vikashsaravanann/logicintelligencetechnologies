-- Store the exact clauses a person signed, so later wording changes to the
-- agreement templates never alter what a signed agreement shows.
alter table public.digital_agreements
  add column if not exists signed_clauses jsonb;

comment on column public.digital_agreements.signed_clauses is
  'Snapshot of the rendered clauses at signing time; its canonical SHA-256 equals sha256_hash.';
