-- Logic Super Intelligence 1.0 lineup: Swift, Core, Prism, Forge, Apex.
-- Old ids (opus, cadence, symphony) are mapped to the closest new model.

-- 1. Saved tasks: move to new ids and widen the check.
ALTER TABLE public.user_tasks DROP CONSTRAINT IF EXISTS user_tasks_model_id_check;
UPDATE public.user_tasks SET model_id = CASE model_id
  WHEN 'opus' THEN 'swift' WHEN 'cadence' THEN 'core' WHEN 'symphony' THEN 'apex' ELSE model_id END;
ALTER TABLE public.user_tasks ALTER COLUMN model_id SET DEFAULT 'swift';
ALTER TABLE public.user_tasks ADD CONSTRAINT user_tasks_model_id_check
  CHECK (model_id IN ('swift', 'core', 'prism', 'forge', 'apex', 'opus', 'cadence', 'symphony'));

-- 2. Custom assistants default model.
ALTER TABLE public.logic_assistants DROP CONSTRAINT IF EXISTS logic_assistants_default_model_check;
UPDATE public.logic_assistants SET default_model = CASE default_model
  WHEN 'opus' THEN 'swift' WHEN 'cadence' THEN 'core' WHEN 'symphony' THEN 'apex' ELSE default_model END;
ALTER TABLE public.logic_assistants ALTER COLUMN default_model SET DEFAULT 'swift';
ALTER TABLE public.logic_assistants ADD CONSTRAINT logic_assistants_default_model_check
  CHECK (default_model IN ('swift', 'core', 'prism', 'forge', 'apex', 'opus', 'cadence', 'symphony'));

-- 3. API usage log default.
ALTER TABLE public.api_usage_logs ALTER COLUMN model SET DEFAULT 'logic-swift-1.0';

-- 4. Rate cards (integer micro-USD and paise per 1M tokens; FX ₹92.39 per $1).
UPDATE public.api_rate_cards SET active = false WHERE id IN ('opus', 'cadence', 'symphony');
INSERT INTO public.api_rate_cards (
  id, api_id, display_name, upstream_groq_model, context_window,
  groq_base_input_micro_usd_1m, groq_base_cached_micro_usd_1m, groq_base_output_micro_usd_1m,
  retail_input_micro_usd_1m, retail_cached_micro_usd_1m, retail_output_micro_usd_1m,
  retail_input_paise_1m, retail_cached_paise_1m, retail_output_paise_1m,
  batch_discount_bps, fx_paise_per_usd, version, active
)
VALUES
  ('swift', 'logic-swift-1.0', 'Logic Swift 1.0', 'openai/gpt-oss-20b', 131072,
   75000, 37500, 300000, 350000, 180000, 750000, 3234, 1663, 6929, 4000, 9239, 1, true),
  ('core', 'logic-core-1.0', 'Logic Core 1.0', 'openai/gpt-oss-20b', 131072,
   75000, 37500, 300000, 550000, 280000, 1250000, 5081, 2587, 11549, 4000, 9239, 1, true),
  ('prism', 'logic-prism-1.0', 'Logic Prism 1.0', 'qwen/qwen3.8-27b', 131072,
   290000, 145000, 590000, 1400000, 700000, 6500000, 12935, 6467, 60054, 4000, 9239, 1, true),
  ('forge', 'logic-forge-1.0', 'Logic Forge 1.0', 'openai/gpt-oss-120b', 131072,
   150000, 75000, 600000, 850000, 420000, 2100000, 7853, 3880, 19402, 4000, 9239, 1, true),
  ('apex', 'logic-apex-1.0', 'Logic Apex 1.0', 'openai/gpt-oss-120b', 131072,
   150000, 75000, 600000, 1250000, 620000, 3400000, 11549, 5728, 31413, 4000, 9239, 1, true)
ON CONFLICT (id) DO UPDATE SET
  api_id = EXCLUDED.api_id, display_name = EXCLUDED.display_name,
  upstream_groq_model = EXCLUDED.upstream_groq_model,
  groq_base_input_micro_usd_1m = EXCLUDED.groq_base_input_micro_usd_1m,
  groq_base_cached_micro_usd_1m = EXCLUDED.groq_base_cached_micro_usd_1m,
  groq_base_output_micro_usd_1m = EXCLUDED.groq_base_output_micro_usd_1m,
  retail_input_micro_usd_1m = EXCLUDED.retail_input_micro_usd_1m,
  retail_cached_micro_usd_1m = EXCLUDED.retail_cached_micro_usd_1m,
  retail_output_micro_usd_1m = EXCLUDED.retail_output_micro_usd_1m,
  retail_input_paise_1m = EXCLUDED.retail_input_paise_1m,
  retail_cached_paise_1m = EXCLUDED.retail_cached_paise_1m,
  retail_output_paise_1m = EXCLUDED.retail_output_paise_1m,
  active = true, updated_at = now();
