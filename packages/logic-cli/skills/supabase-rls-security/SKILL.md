---
name: Supabase RLS Security
description: Enforce fail-closed Supabase Row Level Security policies, owner-scoped predicates, and service_role isolation.
---
# Supabase RLS Security

1. Always run `ALTER TABLE public.<table> ENABLE ROW LEVEL SECURITY;` in every migration creating user-accessible tables.
2. Never allow anonymous `USING (true)` policies on private, financial, or support tables.
3. Enforce strict `auth.uid() = user_id` checks on user tables and restrict `supabaseAdmin` (`service_role`) exclusively to server-side routes after auth verification.
4. Ensure migrations remain idempotent (`CREATE TABLE IF NOT EXISTS`, `DROP POLICY IF EXISTS`).
