import type { Metadata } from "next";
import { must } from "@/lib/supabase/read";
import { db, getSignedInUser, usageLimitsFor } from "@/lib/logic/server";
import { CONSOLE_USAGE_DAYS, CONSOLE_USAGE_FIELDS, CONSOLE_USAGE_ROWS } from "@/config/console-usage";
import { apiKeyLimit } from "@/lib/logic/api-keys";
import { logicPlan } from "@/config/logic-plans";
import { ConsoleLanding } from "./ConsoleLanding";
import { ConsoleClient, type ConsoleKeyRecord, type ConsoleUsageRow } from "./ConsoleClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  alternates: { canonical: "/console" },
  title: "Logic Console — Developer Platform & Telemetry | LIT",
  description:
    "Manage scoped API keys, monitor real-time token & latency graphs, test models in Workbench, and verify Universal MCP connections.",
  openGraph: {
    type: "website",
    title: "Logic Console — Developer Platform & Telemetry",
    description: "Manage scoped API keys, Workbench & Universal MCP telemetry.",
    images: [{ url: "/og/console.jpg", width: 1200, height: 630, alt: "Logic Console" }],
  },
  twitter: { card: "summary_large_image", images: ["/og/console.jpg"] },
};

export default async function ConsolePage() {
  const user = await getSignedInUser();

  // Signed-out users see the clean dotted-canvas Logic Console entry screen (matching Claude Console).
  // Already authenticated LIT users auto-pass seamlessly into the full Console dashboard.
  if (!user) {
    return <ConsoleLanding />;
  }

  const [quota, keyRows, usageRows, walletRes] = await Promise.all([
    usageLimitsFor(user),
    must(db
      .from("logic_api_keys")
      .select("id, name, prefix, last4, requests, scopes, expires_at, source_label, created_at, last_used_at")
      .eq("user_id", user.id)
      .is("revoked_at", null)
      .order("created_at", { ascending: false })),
    must(db
      .from("api_usage_logs")
      .select(CONSOLE_USAGE_FIELDS)
      .eq("user_id", user.id)
      .gte("created_at", new Date(Date.now() - CONSOLE_USAGE_DAYS * 86_400_000).toISOString())
      .order("created_at", { ascending: false })
      .limit(CONSOLE_USAGE_ROWS)),
    db
      .from("credit_wallets")
      .select("prepaid_balance_paise, promo_balance_paise")
      .eq("user_id", user.id)
      .maybeSingle(),
  ]);

  const plan = logicPlan(quota.planId);
  const walletRow = walletRes.data as { prepaid_balance_paise?: number; promo_balance_paise?: number } | null;
  const walletBalancePaise = (walletRow?.prepaid_balance_paise ?? 0) + (walletRow?.promo_balance_paise ?? 0);

  return (
    <main id="main-content" className="min-h-screen bg-[var(--lit-bg,#FFFFFF)] text-[var(--lit-ink,#121826)]">
      <ConsoleClient
        userId={user.id}
        userEmail={user.email ?? ""}
        userAvatarUrl={(() => { const m = (user.user_metadata ?? {}) as { avatar_url?: unknown; picture?: unknown }; const u = typeof m.avatar_url === "string" ? m.avatar_url : typeof m.picture === "string" ? m.picture : ""; return /^https:\/\//.test(u) ? u : null; })()}
        planId={quota.planId}
        planName={plan.name}
        initialKeys={(keyRows ?? []) as ConsoleKeyRecord[]}
        keyLimit={apiKeyLimit(quota.planId, quota.unlimited)}
        initialUsage={(usageRows ?? []) as ConsoleUsageRow[]}
        unlimited={quota.unlimited}
        sessionPctUsed={quota.session.percent}
        weekPctUsed={quota.week.percent}
        walletBalancePaise={walletBalancePaise}
      />
    </main>
  );
}
