import type { Metadata } from "next";
import { binList, type BinEntry } from "@/lib/admin/bin";
import { daysLeft } from "@/lib/admin/bin-rules";
import { requireCapabilityPage } from "@/lib/auth/session";
import { formatIST } from "@/lib/format/datetime";
import { recordFailure } from "@/lib/ops/failure";
import { AdminBackLink } from "../components/AdminBackLink";
import { AdminEmpty, AdminPageHeader } from "../components/ui";
import { BinTable } from "./BinTable";

export const metadata: Metadata = { title: "Bin | Admin | Logic Intelligence Technologies", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function BinPage() {
  await requireCapabilityPage("approvals.decide", "/admin/bin");
  const entries = await binList().catch(async (e: unknown): Promise<BinEntry[] | null> => { await recordFailure("bin: list", e); return null; });
  const now = new Date();
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader back={<AdminBackLink href="/admin/command-center" label="Dashboard" />} title="Bin" description="Deleted things stay here for 30 days. Restore brings them back with everything that belongs to them." />
      {entries ? (
        <BinTable rows={entries.map((e) => ({ id: e.id, kind: e.kind, ref: e.ref, title: e.title, by: e.deleted_by, when: formatIST(e.deleted_at), days: daysLeft(e.expires_at, now) }))} />
      ) : (
        <AdminEmpty title="The bin could not be loaded" body="Please load the page again in a minute." />
      )}
    </div>
  );
}
