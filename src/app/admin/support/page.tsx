import { AdminEmpty, AdminPageHeader, adminButton } from "@/components/portal/ui";
import { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { AdminBackLink } from "../components/AdminBackLink";
import { SupportQueueTable, type TicketRow } from "./support-queue-table";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Support tickets | Admin | Logic Intelligence Technologies",
  description: "Enterprise ticket triage, client inquiries, priority escalation, and SLA tracking.",
  robots: {
    index: false,
    follow: false,
  },
};

export const revalidate = 0;

export default async function AdminSupportPage() {
  await requireCapabilityPage("support.read", "/admin/support");

  const { data: rawTickets, error } = await supabaseAdmin
    .from("support_tickets")
    .select("*")
    .order("created_at", { ascending: false });

  const tickets = (rawTickets ?? []) as TicketRow[];

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/command-center" label="Command Center" />}
        title="Support tickets"
        description="Client issues and requests. Open a ticket to reply, change its priority or close it."
        actions={
          <Link href="/support" target="_blank" className={adminButton("secondary")}>
            Public support page
          </Link>
        }
      />

      {error ? (
        <AdminEmpty title="Tickets could not be loaded" body="The database did not respond. Refresh the page; if it keeps failing, check System Status." />
      ) : (
        <SupportQueueTable tickets={tickets} />
      )}
    </div>
  );
}
