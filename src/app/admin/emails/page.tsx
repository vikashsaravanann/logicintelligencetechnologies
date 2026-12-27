import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader, AdminStat, adminButton } from "@/app/admin/components/ui";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { AdminBackLink } from "../components/AdminBackLink";
import { EmailNavTabs } from "./components/EmailNavTabs";
import { outboxHref, STATUS_FILTERS } from "./components/email-status";
import { OutboxTable } from "./components/OutboxTable";

export const metadata: Metadata = {
  title: "Emails | Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const TILES = [
  { filter: "sent", label: "Sent", hint: "Handed to the mail server" },
  { filter: "waiting", label: "Waiting", hint: "Not sent yet, or scheduled" },
  { filter: "failed", label: "Failed", hint: "Not sent" },
  { filter: "test", label: "Test only", hint: "Saved, never sent" },
] as const;

/** Counted by the database, so the numbers stay right after more than 1000 emails. */
async function countOf(filter: string): Promise<number | null> {
  const statuses = STATUS_FILTERS.find((f) => f.value === filter)!.statuses;
  const { count, error } = await supabaseAdmin.from("email_outbox").select("id", { count: "exact", head: true }).in("status", [...statuses]);
  return error ? null : count ?? 0;
}

export default async function EmailsPage() {
  await requireCapabilityPage("emails.read", "/admin/emails");

  const [recent, ...counts] = await Promise.all([
    supabaseAdmin.from("email_outbox").select("*").order("created_at", { ascending: false }).limit(10),
    ...TILES.map((tile) => countOf(tile.filter)),
  ]);
  if (recent.error) console.error("[emails]", recent.error.message);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink />}
        title="Emails"
        description="What the website sent, and where to write a new email."
        actions={<Link href="/admin/emails/new" className={adminButton("primary")}>Compose</Link>}
      />
      <EmailNavTabs />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {TILES.map((tile, i) => (
          <AdminStat key={tile.filter} label={tile.label} hint={tile.hint} value={counts[i] ?? "?"} href={outboxHref({ q: "", status: tile.filter, page: 1 })} />
        ))}
      </div>

      <section className="space-y-3" aria-labelledby="latest">
        <div className="flex items-center justify-between gap-3">
          <h2 id="latest" className="text-sm font-bold text-[var(--lit-navy,#0B2545)]">Latest emails</h2>
          <Link href="/admin/emails/outbox" className={adminButton("secondary", "sm")}>See all</Link>
        </div>
        {recent.error ? (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">The emails could not be read. Reload the page to try again.</p>
        ) : (
          <OutboxTable rows={recent.data ?? []} emptyTitle="No emails yet" />
        )}
      </section>
    </div>
  );
}
