-- Indexes for the Logic Super Intelligence tables added this round, matching how they are queried.
create index if not exists logic_shares_user_created_idx on public.logic_shares (user_id, created_at desc) where revoked_at is null;
create index if not exists logic_message_ratings_created_idx on public.logic_message_ratings (created_at desc);
create index if not exists logic_message_ratings_consent_idx on public.logic_message_ratings (message_id) where consent;
create index if not exists logic_memories_user_created_idx on public.logic_memories (user_id, created_at desc);
create index if not exists logic_assistants_user_created_idx on public.logic_assistants (user_id, created_at desc);
create index if not exists logic_api_keys_user_active_idx on public.logic_api_keys (user_id, created_at desc) where revoked_at is null;
create index if not exists logic_messages_conversation_created_idx on public.logic_messages (conversation_id, created_at);
-- Training export reads opted-in users by a JSON flag.
create index if not exists user_settings_improve_model_idx on public.user_settings ((prefs->>'improveModel')) where prefs->>'improveModel' = 'true';
