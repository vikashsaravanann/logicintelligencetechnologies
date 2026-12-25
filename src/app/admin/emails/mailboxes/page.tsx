import type { Metadata } from "next";
import { Mail } from "lucide-react";
import { AdminPageHeader, AdminPill } from "@/components/portal/ui";
import { COMPANY } from "@/config/company";
import { requireCapabilityPage } from "@/lib/auth/session";
import { hasSenderCredentials, verifySmtpConnection } from "@/lib/email/smtp";
import { formatIST } from "@/lib/format/datetime";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { AdminBackLink } from "../../components/AdminBackLink";
import { EmailNavTabs } from "../components/EmailNavTabs";

export const metadata: Metadata = {
  title: "Mailboxes | Emails | Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/** Every other sender name uses the password of the hello mailbox (see lib/email/smtp.ts). */
const MAILBOXES = [
  { key: "hello", title: "Business mail", use: "Quotations, agreements, answers to enquiries", senders: ["hello", "vikash", "admin", "support", "contact"] },
  { key: "noReply", title: "Automatic mail", use: "Codes, confirmations, invoices, receipts", senders: ["noReply"] },
] as const;

async function readMailbox(box: (typeof MAILBOXES)[number]) {
  const outbox = () => supabaseAdmin.from("email_outbox").select("sent_at", { count: "exact" }).in("sender", [...box.senders]);
  const [connection, sent, failed] = await Promise.all([
    verifySmtpConnection(box.key),
    outbox().eq("status", "sent").order("sent_at", { ascending: false }).limit(1),
    outbox().in("status", ["failed", "dead_letter"]).limit(1),
  ]);
  for (const { error } of [sent, failed]) if (error) console.error("[mailboxes]", error.message);
  return {
    ...box,
    address: COMPANY.emails[box.key],
    // Without its own password a mailbox would be tested with the other one's.
    connection: { ...connection, ok: connection.ok && hasSenderCredentials(box.key) },
    sent: sent.error ? null : sent.count ?? 0,
    lastSent: sent.data?.[0]?.sent_at ?? null,
    failed: failed.error ? null : failed.count ?? 0,
  };
}

export default async function MailboxesPage() {
  await requireCapabilityPage("emails.read", "/admin/emails/mailboxes");
  const mailboxes = await Promise.all(MAILBOXES.map(readMailbox));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader back={<AdminBackLink />} title="Mailboxes" description="The two mailboxes the website sends from. The sign-in is tested each time you open this page." />
      <EmailNavTabs />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {mailboxes.map((box) => (
          <section key={box.key} aria-label={box.title} className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex min-w-0 items-start gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--lit-cloud,#F7F9FC)] text-[#1565C0]">
                  <Mail aria-hidden className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-bold text-[var(--lit-navy,#0B2545)]">{box.title}</h2>
                  <p className="break-all text-sm text-[var(--lit-text-muted,#52677C)]">{box.address}</p>
                </div>
              </div>
              <AdminPill tone={box.connection.ok ? "green" : "red"}>{box.connection.ok ? "Sign-in works" : "Sign-in failed"}</AdminPill>
            </div>
            <dl className="mt-5 space-y-3 border-t border-[var(--lit-border-light,#DFE7EF)] pt-4 text-sm">
              {[
                ["Used for", box.use],
                ["Mail server", box.connection.host || "Not set"],
                ["Emails sent", box.sent === null ? "Could not be read" : String(box.sent)],
                ["Last email sent", box.lastSent ? formatIST(box.lastSent) : "None yet"],
                ["Failed emails", box.failed === null ? "Could not be read" : String(box.failed)],
              ].map(([label, value]) => (
                <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                  <dt className="text-[var(--lit-text-muted,#52677C)]">{label}</dt>
                  <dd className="font-semibold text-[var(--lit-navy,#0B2545)]">{value}</dd>
                </div>
              ))}
            </dl>
            {box.connection.ok ? null : (
              <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                The mail server did not accept the sign-in. Check the app password of this mailbox in Zoho and in the website settings.
              </p>
            )}
          </section>
        ))}
      </div>
    </div>
  );
}
