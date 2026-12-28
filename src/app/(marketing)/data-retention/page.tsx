import React from "react";
import type { Metadata } from "next";
import { LegalFrame, LegalSection, LegalList, LegalTable, LegalLink } from "@/components/legal/LegalFrame";
import { COMPANY } from "@/config/company";
import { oneLineText } from "@/lib/brand-name";

export const metadata: Metadata = {
  title: "Data Control and Retention | Logic Intelligence Technologies",
  description:
    "How long Logic Intelligence Technologies keeps each kind of data, and how to export or delete your data under India's DPDP Act, 2023.",
  alternates: { canonical: "/data-retention" },
};

/** Data, how long, your control. */
const ROWS: [string, string, string][] = [
  ["Logic Super Intelligence chats, files and memories", "Until you delete them or close your account. With history off, new chats are not saved.", "Delete them yourself, or export them in Settings"],
  ["Logic Super Intelligence settings and usage counts", "While your account is open", "Change settings at any time"],
  ["Your own AI provider key", "Until you remove it or close your account", "Settings: remove the key"],
  ["Training examples from Logic Super Intelligence", "Only with your permission. Removed at the next weekly run after you turn the switch off", "Settings: the switch"],
  ["Chats on WhatsApp, Instagram and Telegram", "Until you ask us to delete them", "Ask us by email or in the chat"],
  ["Learning notes of our assistant from finished chats, without personal data, from 1 January 2027", "Until we delete them", "Write “stop learning” to switch it off for your chat, or “forget this” to leave out what you have written so far"],
  ["Pictures for Groundline", "Not stored by Groundline after the answer", "Nothing to delete"],
  ["Voice input in Logic Super Intelligence", "The sound is turned into text and not saved", "Delete the chat that holds the text"],
  ["Enquiries, consultations and contact forms", "24 months from the last contact", "Ask us to delete earlier"],
  ["Pictures and recordings of a website fault", "90 days", "Deleted automatically, or earlier when you ask"],
  ["Client project records and files", "Until you ask us to delete them", "Ask us by email"],
  ["Account and sign-in records", "While the account is open. Sign-in history up to 3 years", "Request deletion of the account"],
  ["Agreements and signed documents", "7 years", "Cannot be deleted earlier"],
  ["Payments, invoices and receipts", "8 years, as tax rules ask", "Cannot be deleted earlier"],
  ["Error and technical records", "90 days at the latest", "Deleted automatically"],
  ["Entries deleted in our admin area", "30 days in a bin, then gone", "Ask us if something was deleted by mistake"],
  ["Weekly copy of the database", "About 90 days at the longest", "Replaced over time"],
];

export default function DataRetentionPage() {
  return (
    <LegalFrame eyebrow="Your data" title="Data Control and Retention" description="What we keep, for how long, and how you can export or delete it.">
      <div className="space-y-3">
        <h2 className="text-lg font-bold text-[#121826]">How long we keep data</h2>
        <LegalTable head={["Data", "How long we keep it", "Your control"]} rows={ROWS.map((r) => r.map(oneLineText))} />
        <p className="text-sm leading-relaxed">
          Deleted data can stay in a backup copy until that copy expires. Paid invoices, receipts and signed agreements are kept as the law asks.
        </p>
      </div>

      <LegalSection title="Export your data">
        <p>
          Signed in, open <LegalLink href="/settings/privacy">Settings › Logic history</LegalLink> and choose <strong>Export my data</strong>. You get a JSON
          file with your profile, settings, Logic Super Intelligence chats, support tickets, payments, bookings and invoices.
        </p>
      </LegalSection>

      <LegalSection title="Delete your data">
        <LegalList
          items={[
            "Chats: delete one in Logic Super Intelligence, or all of them in Settings › Logic history. This happens at once.",
            "Your account: choose to delete it in Settings › Logic history. We confirm by email and erase your data within 30 days, except records that the law makes us keep.",
            <>
              Without an account: write to <LegalLink href={`mailto:${COMPANY.email}?subject=Data%20request`}>{COMPANY.email}</LegalLink> from the address we
              know you by, or message {COMPANY.phone}.
            </>,
          ]}
        />
      </LegalSection>

      <LegalSection title="Your rights">
        <p>
          The DPDP Act, 2023 gives you rights over your data. The <LegalLink href="/privacy">Privacy Policy</LegalLink> explains them.
        </p>
      </LegalSection>
    </LegalFrame>
  );
}
