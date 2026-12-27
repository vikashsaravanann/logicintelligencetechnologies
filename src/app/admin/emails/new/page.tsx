import type { Metadata } from "next";
import { AdminPageHeader } from "@/app/admin/components/ui";
import { requireCapabilityPage } from "@/lib/auth/session";
import { COMPOSE_SENDERS } from "@/lib/email/compose-shared";
import { getSmtpFromAddress } from "@/lib/email/smtp";
import { isQStashPublishConfigured } from "@/lib/qstash/client";
import { AdminBackLink } from "../../components/AdminBackLink";
import { AdminTriggers } from "../../components/AdminTriggers";
import { EmailNavTabs } from "../components/EmailNavTabs";
import { ComposeClient } from "./compose-client";

export const metadata: Metadata = {
  title: "Compose | Emails | Admin",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ComposePage() {
  const session = await requireCapabilityPage("emails.send", "/admin/emails/new");
  // What the reader sees in From. Several names share the mailbox that signs in.
  const senders = COMPOSE_SENDERS.map((s) => ({ key: s.key, label: s.label, replyTo: s.replyTo, from: getSmtpFromAddress(s.key).replace(/"/g, "") }));

  return (
    <div className="mx-auto max-w-[1440px] space-y-6">
      <AdminPageHeader back={<AdminBackLink href="/admin/emails" label="Emails" />} title="Compose" description="Write an email, look at it, then send it." />
      <EmailNavTabs />
      <ComposeClient
        senders={senders}
        ownEmail={session.email}
        laterNote={isQStashPublishConfigured() ? "It goes out within about half an hour after this time." : "It goes out at the next mail run after this time. This can take some hours."}
      />
      <details className="rounded-2xl border border-[var(--lit-border-light,#DFE7EF)] bg-white">
        <summary className="cursor-pointer px-5 py-4 text-sm font-bold text-[var(--lit-navy,#0B2545)]">Ready-made system emails</summary>
        <div className="border-t border-[var(--lit-border-light,#DFE7EF)] p-3 sm:p-5">
          <AdminTriggers />
        </div>
      </details>
    </div>
  );
}
