import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { LegalPageHero } from "@/components/legal/LegalPageHero";
import { LegalContactCard } from "@/components/legal/LegalContactCard";
import { COMPANY, LEGAL_LAST_UPDATED } from "@/config/company";

export const metadata: Metadata = {
  title: "Data Control & Retention | Logic Intelligence Technologies",
  description:
    "How long Logic Intelligence Technologies keeps each kind of data, and how to export or delete your data under India's DPDP Act, 2023.",
  alternates: { canonical: "/data-retention" },
};

const ROWS = [
  { data: "Logic Super Intelligence conversations", kept: "Until you delete them, turn off history, or close your account", control: "Settings › Privacy: export, delete all chats, history on/off" },
  { data: "Logic Super Intelligence settings and preferences", kept: "While your account is open", control: "Settings: every tab can be changed at any time" },
  { data: "Your own AI provider keys", kept: "Until you remove the key or close your account", control: "Settings › API Keys: remove a key at any time" },
  { data: "Logic Super Intelligence daily usage counts", kept: "13 months", control: "Shown in Settings › Usage" },
  { data: "Groundline images", kept: "Not stored: processed for the request, then discarded", control: "Nothing to delete" },
  { data: "Logic Voice audio", kept: "Not stored as a recording", control: "Transcripts and action logs: per client agreement" },
  { data: "Website assistant chats", kept: "Not stored after the conversation ends", control: "Nothing to delete" },
  { data: "Enquiries, consultations and contact forms", kept: "24 months from last contact", control: "Email us to delete earlier" },
  { data: "Pictures and recordings of a website fault", kept: "90 days", control: "Deleted automatically. Email us to delete earlier" },
  { data: "Account and sign-in records", kept: "While your account is open, plus 3 years of security logs", control: "Settings › Privacy: request account deletion" },
  { data: "Agreements and signed documents", kept: "7 years (contract records)", control: "Legal hold: cannot be deleted early" },
  { data: "Payments, invoices and receipts", kept: "8 years (Indian tax rules)", control: "Legal hold: cannot be deleted early" },
  { data: "Security and rate-limit logs", kept: "30 to 90 days", control: "Deleted automatically" },
  { data: "Backup copies of the database", kept: "About 4 weeks", control: "Replaced automatically" },
];

export default function DataRetentionPage() {
  return (
    <PageShell>
      <LegalPageHero
        eyebrow="Your data, your control"
        title="Data Control & Retention"
        description="What we keep, for how long, and how you can export or delete it."
      />
      <section className="bg-white py-14 sm:py-16">
        <div className="mx-auto flex max-w-5xl flex-col gap-6 px-4 text-[#334155] sm:px-6 lg:px-8">
          <p className="border-b border-[#DFE7EF] pb-4 text-sm font-medium text-[#52677C]">Last updated: {LEGAL_LAST_UPDATED}</p>

          <div className="overflow-x-auto rounded-3xl border border-[#DFE7EF]">
            <table className="stack-table w-full text-left text-sm md:min-w-[640px]">
              <thead className="bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-[0.08em] text-[#52677C]">
                <tr>
                  <th className="p-4">Data</th>
                  <th className="p-4">How long we keep it</th>
                  <th className="p-4">Your control</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF2F6]">
                {ROWS.map((r) => (
                  <tr key={r.data}>
                    <td data-label="Data" className="p-4 align-top font-semibold text-[#121826]">{r.data}</td>
                    <td data-label="How long we keep it" className="p-4 align-top">{r.kept}</td>
                    <td data-label="Your control" className="p-4 align-top text-[#52677C]">{r.control}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <section className="rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 sm:p-8">
            <h2 className="text-lg font-bold text-[#121826]">Export your data</h2>
            <p className="mt-3 text-sm leading-relaxed">
              Signed in? Go to <Link href="/settings/privacy" className="font-semibold text-[#1565C0] hover:underline">Settings › Logic history</Link> and choose
              <strong> Export my data</strong>. You get a JSON file with your profile, settings, Logic Super Intelligence conversations, support tickets, and payment and
              booking records straight away.
            </p>
          </section>

          <section className="rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 sm:p-8">
            <h2 className="text-lg font-bold text-[#121826]">Delete your data</h2>
            <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed">
              <li><strong>Chats:</strong> delete one conversation from Logic Super Intelligence, or all of them from Settings › Privacy. This happens immediately.</li>
              <li>
                <strong>Your account:</strong> choose <strong>Request account deletion</strong> in Settings › Privacy. We confirm by email and erase
                your data within 30 days, except records we must keep by law (agreements, invoices and payments), which are kept only for the periods above.
              </li>
              <li>
                Not signed in? Email <a href={`mailto:${COMPANY.email}?subject=Data%20request`} className="font-semibold text-[#1565C0] hover:underline">{COMPANY.email}</a>{" "}
                from the address we know you by.
              </li>
            </ul>
          </section>

          <section className="rounded-3xl border border-[#DFE7EF] bg-[#F8FAFC] p-6 sm:p-8">
            <h2 className="text-lg font-bold text-[#121826]">Your rights under the DPDP Act, 2023</h2>
            <p className="mt-3 text-sm leading-relaxed">
              You can ask for a summary of your data, correction, erasure, and grievance redress, and you can nominate someone to act for you. See our{" "}
              <Link href="/privacy" className="font-semibold text-[#1565C0] hover:underline">Privacy Policy</Link> for full details and response times.
            </p>
          </section>

          <LegalContactCard />
        </div>
      </section>
    </PageShell>
  );
}
