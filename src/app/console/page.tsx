import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { db, getSignedInUser, usageLimitsFor } from "@/lib/logic/server";
import { apiKeyLimit } from "@/lib/logic/api-keys";
import { logicPlan } from "@/config/logic-plans";
import { ConsoleClient, type ConsoleKeyRecord, type ConsoleUsageRow } from "./ConsoleClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Developer Console | Logic Intelligence Technologies",
  description:
    "Manage scoped API keys, OAuth 2.1 MCP connections, usage telemetry, and CLI access for Logic Super Intelligence.",
};

export default async function ConsolePage() {
  const user = await getSignedInUser();
  if (!user) {
    redirect("/login?next=/console");
  }

  const [quota, { data: keyRows }, { data: usageRows }] = await Promise.all([
    usageLimitsFor(user),
    db
      .from("logic_api_keys")
      .select("id, name, prefix, last4, requests, scopes, expires_at, source_label, created_at, last_used_at")
      .eq("user_id", user.id)
      .is("revoked_at", null)
      .order("created_at", { ascending: false }),
    db
      .from("api_usage_logs")
      .select("id, source, model, endpoint, input_tokens, output_tokens, latency_ms, status_code, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(100),
  ]);

  const plan = logicPlan(quota.planId);

  return (
    <main className="min-h-screen bg-[var(--lit-bg)] text-[var(--lit-ink)]">
      <ConsoleClient
        userEmail={user.email ?? ""}
        planId={quota.planId}
        planName={plan.name}
        initialKeys={(keyRows ?? []) as ConsoleKeyRecord[]}
        keyLimit={apiKeyLimit(quota.planId)}
        initialUsage={(usageRows ?? []) as ConsoleUsageRow[]}
        sessionPctUsed={quota.session.percent}
        weekPctUsed={quota.week.percent}
      />
    </main>
  );
}
