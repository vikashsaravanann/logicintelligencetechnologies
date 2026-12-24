import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { summarizeAiActivity, type AiLiveSnapshot, type ChannelRow, type UsageRow } from "@/lib/admin/ai-live";

const PAGE = 1000; // Supabase returns at most this many rows at once.
const MAX_ROWS = 5000;

/** Last 24 hours of AI requests and channel replies, summarised for the live board. Throws when they cannot be read. */
export async function loadAiLive(): Promise<AiLiveSnapshot> {
  const since = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
  const usage = async () => {
    const rows: UsageRow[] = [];
    for (let from = 0; from < MAX_ROWS; from += PAGE) {
      const { data, error } = await supabaseAdmin
        .from("api_usage_logs")
        .select("created_at, source, model, endpoint, latency_ms, status_code, input_tokens, output_tokens, key:logic_api_keys(name)")
        .gte("created_at", since)
        .order("created_at", { ascending: false })
        .range(from, from + PAGE - 1);
      if (error) throw new Error(`AI usage could not be read: ${error.message}`);
      const page = (data ?? []) as unknown as (Omit<UsageRow, "key_name"> & { key: { name: string } | null })[];
      rows.push(...page.map(({ key, ...row }) => ({ ...row, key_name: key?.name ?? null })));
      if (page.length < PAGE) break;
    }
    return rows;
  };
  const channels = supabaseAdmin
    .from("channel_messages")
    .select("created_at, channel, status")
    .eq("direction", "out")
    .is("sent_by", null)
    .gte("created_at", since)
    .order("created_at", { ascending: false })
    .limit(PAGE);
  const [rows, channel] = await Promise.all([usage(), channels]);
  if (channel.error) throw new Error(`Channel replies could not be read: ${channel.error.message}`);
  return summarizeAiActivity(rows, (channel.data ?? []) as ChannelRow[], Date.now());
}
