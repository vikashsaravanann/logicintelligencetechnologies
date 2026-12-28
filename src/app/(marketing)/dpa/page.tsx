import React from "react";
import type { Metadata } from "next";
import { LegalFrame, LegalSection, LegalBoxes, LegalTable, LegalLink } from "@/components/legal/LegalFrame";
import { COMPANY } from "@/config/company";

export const metadata: Metadata = {
  title: "Data Processing Addendum (DPA) | Logic Intelligence Technologies",
  description:
    "How Logic Intelligence Technologies handles personal data for its clients: instructions, protection, sub-processors, incidents, and return and deletion.",
  alternates: { canonical: "/dpa" },
};

const NAME = COMPANY.nameOnOneLine;

const SUB_PROCESSORS: [string, string][] = [
  ["Vercel", "Hosting of the website and applications."],
  ["Supabase", "Database, sign-in and file storage."],
  ["Cashfree Payments", "Online payments and refunds."],
  ["Zoho", "Email."],
  ["Google", "Copies of the database and records in Google Drive, meetings and calendar."],
  ["Meta and Telegram", "Delivery of messages on their services."],
  ["AI computing providers", "Running the AI models that answer a request."],
  ["Upstash", "Request limits and timed jobs."],
  ["GitHub", "Source code, tests and timed jobs."],
];

export default function DataProcessingAddendumPage() {
  return (
    <LegalFrame eyebrow="For our clients" title="Data Processing Addendum" description="The rules for personal data that we handle for a client, under India's DPDP Act, 2023.">
      <LegalSection title="1. When it applies">
        <p>
          This addendum belongs to the agreement between you, the client, and {NAME}. You decide why and how your personal data is used (you are the Data
          Fiduciary). We handle it for you (we are the Data Processor). It applies to systems, products and messaging assistants that we run for you. If your
          signed agreement says something else, the agreement comes first.
        </p>
      </LegalSection>

      <LegalSection title="2. Your instructions">
        <p>
          We use your data only for your project and as you instruct us in writing. We never sell or rent it, use it for advertising or give it to another
          client. Talks inside client projects and documents are never used to teach our assistant.
        </p>
      </LegalSection>

      <LegalSection title="3. How we protect it">
        <LegalBoxes
          items={[
            { title: "Separate records", text: "Database rules separate the records of each account, in addition to the checks in the application." },
            { title: "Encryption", text: "Connections use HTTPS. Our hosting providers encrypt the database and file storage." },
            { title: "Access", text: "Only people who need the data for your project get it. You give access to your systems by invitation, never by sending a password, and you can take it back." },
            { title: "Confidentiality", text: "The people who work on your project keep your information secret." },
          ]}
        />
      </LegalSection>

      <LegalSection title="4. Other processors">
        <p>You agree that we use these companies. Which of them touch your data depends on what we run for you.</p>
        <LegalTable head={["Company", "What it does"]} rows={SUB_PROCESSORS} />
        <p>Accounts registered in your own name, such as your hosting or domain, are your own contracts.</p>
      </LegalSection>

      <LegalSection title="5. Security incidents">
        <p>When we confirm a security incident that affects your data, we tell you within 24 hours, with what we know and what we do about it.</p>
      </LegalSection>

      <LegalSection title="6. End of the work">
        <p>
          When the work ends, we give you your data and delete our copy from the running systems within 30 days. Copies in backups
          are removed as the backups expire, at the latest after about 90 days. Paid invoices, receipts and signed agreements are kept as the law asks.
        </p>
      </LegalSection>

      <p className="text-sm">
        Related: <LegalLink href="/security">Security</LegalLink> · <LegalLink href="/privacy">Privacy Policy</LegalLink> ·{" "}
        <LegalLink href="/contact">Ask us for a signed copy</LegalLink>
      </p>
    </LegalFrame>
  );
}
