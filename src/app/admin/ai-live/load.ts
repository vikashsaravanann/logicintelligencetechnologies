import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { summarizeAiActivity, type AiLiveSnapshot, type ChannelRow, type UsageRow } from "@/lib/admin/ai-live";

/** Last 24 hours of AI requests and channel replies, summarised for the live board. */
export async function loadAiLive(): Promise<AiLiveSnapshot> {
  const since = new Date(Date.now() - 24 * 60 * 60_000).toISOString();
  const [usage, channel] = await Promise.all([
    supabaseAdmin
      .from("api_usage_logs")
      .select("created_at, source, model, latency_ms, status_code, input_tokens, output_tokens")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(5000),
    supabaseAdmin
      .from("channel_messages")
      .select("created_at, channel, status")
      .eq("direction", "out")
      .is("sent_by", null)
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(2000),
  ]);
  return summarizeAiActivity((usage.data ?? []) as UsageRow[], (channel.data ?? []) as ChannelRow[], Date.now());
}
