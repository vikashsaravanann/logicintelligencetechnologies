import type { Metadata } from "next";
import { Sparkles, Mail, Building2 } from "lucide-react";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { formatIST } from "@/lib/format/datetime";
import { AdminBackLink } from "../components/AdminBackLink";
import { AdminEmpty, AdminPageHeader, AdminPill, AdminStat } from "../components/ui";
import { BetaStatusSelect } from "./BetaStatusClient";

export const metadata: Metadata = {
  title: "Beta Requests | Admin | Logic Intelligence Technologies",
  description: "Track beta waitlist demand across mobile apps, connectors, plugins, and early API capabilities.",
  robots: { index: false, follow: false },
};

export const revalidate = 0;

type BetaRow = {
  id: string;
  feature_slug: string;
  feature_name: string;
  name: string | null;
  email: string;
  organization: string | null;
  use_case: string | null;
  platform: string | null;
  source_page: string | null;
  status: string;
  created_at: string;
};

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;

export default async function AdminBetaRequestsPage() {
  await requireCapabilityPage("leads.read", "/admin/beta-requests");

  const data = await must(db
    .from("beta_requests")
    .select("id, feature_slug, feature_name, name, email, organization, use_case, platform, source_page, status, created_at")
    .order("created_at", { ascending: false })
    .limit(500));

  const rows = (data ?? []) as BetaRow[];
  const byFeature = new Map<string, { name: string; count: number }>();
  for (const r of rows) {
    const prev = byFeature.get(r.feature_slug) ?? { name: r.feature_name, count: 0 };
    byFeature.set(r.feature_slug, { name: prev.name, count: prev.count + 1 });
  }
  const summary = Array.from(byFeature.entries()).sort((a, b) => b[1].count - a[1].count);

  return (
    <div className="space-y-6">
      <AdminBackLink href="/admin" label="Dashboard" />
      <AdminPageHeader
        title="Beta Waitlist Requests"
        description="Real-time demand captured from Login Get-the-App, Downloads Mobile Apps, Settings Connectors & Plugins, and API Beta controls."
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <AdminStat label="Total Requests" value={String(rows.length)} />
        <AdminStat label="Requested / Waiting" value={String(rows.filter((r) => r.status === "requested").length)} />
        <AdminStat label="Invited" value={String(rows.filter((r) => r.status === "invited").length)} />
        <AdminStat label="Features Requested" value={String(summary.length)} />
      </div>

      {summary.length > 0 ? (
        <section className="rounded-2xl border border-[#DFE7EF] bg-white p-5">
          <p className="mb-3 text-xs font-bold uppercase tracking-wider text-[#52677C]">Demand by Feature</p>
          <div className="flex flex-wrap gap-2">
            {summary.map(([slug, info]) => (
              <span
                key={slug}
                className="inline-flex items-center gap-2 rounded-full border border-[#DFE7EF] bg-[#F7F9FC] px-3.5 py-1.5 text-xs font-semibold text-[#0B2545]"
              >
                <Sparkles className="h-3.5 w-3.5 text-[#1565C0]" />
                {info.name}
                <span className="rounded-full bg-[#1565C0] px-2 py-0.5 font-mono text-[10px] font-bold text-white">{info.count}</span>
              </span>
            ))}
          </div>
        </section>
      ) : null}

      {rows.length === 0 ? (
        <AdminEmpty
          title="No beta requests yet"
          body="When users click any Beta badge or submit Request for Beta on Mobile App, Connectors, or Developer APIs, requests appear here automatically."
        />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#DFE7EF] bg-white">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-[#DFE7EF] bg-[#F7F9FC] text-xs font-bold uppercase tracking-wider text-[#52677C]">
              <tr>
                <th className="px-4 py-3">Feature</th>
                <th className="px-4 py-3">Requester</th>
                <th className="px-4 py-3">Details / Context</th>
                <th className="px-4 py-3">Source</th>
                <th className="px-4 py-3">Requested</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DFE7EF]">
              {rows.map((r) => (
                <tr key={r.id} className="align-top hover:bg-[#F7F9FC]/60">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-[#0B2545]">{r.feature_name}</p>
                    <p className="font-mono text-[11px] text-[#52677C]">{r.feature_slug}</p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-[#121826]">{r.name || "—"}</p>
                    <p className="inline-flex items-center gap-1 text-xs text-[#1565C0]">
                      <Mail className="h-3 w-3" /> {r.email}
                    </p>
                    {r.organization ? (
                      <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-[#52677C] block">
                        <Building2 className="h-3 w-3" /> {r.organization}
                      </p>
                    ) : null}
                  </td>
                  <td className="px-4 py-3 max-w-xs text-xs text-[#334155]">
                    {r.use_case ? <p className="leading-relaxed">{r.use_case}</p> : <span className="text-[#94A3B8]">Quick Request</span>}
                  </td>
                  <td className="px-4 py-3 text-xs text-[#52677C]">
                    <AdminPill tone="blue">{r.platform || r.source_page || "web"}</AdminPill>
                  </td>
                  <td className="px-4 py-3 text-xs text-[#52677C] whitespace-nowrap">{formatIST(r.created_at)}</td>
                  <td className="px-4 py-3">
                    <BetaStatusSelect id={r.id} initialStatus={r.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
