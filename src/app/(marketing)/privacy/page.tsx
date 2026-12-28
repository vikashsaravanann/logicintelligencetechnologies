import React from "react";
import type { Metadata } from "next";
import { LegalFrame, LegalSection, LegalList, LegalBoxes, LegalTable, LegalLink } from "@/components/legal/LegalFrame";
import { ProductLegalSection } from "@/components/legal/ProductLegalSection";
import { COMPANY } from "@/config/company";
import { REPLY_TIME } from "@/config/reply-times";
import { oneLineText } from "@/lib/brand-name";

export const metadata: Metadata = {
  title: "Privacy Policy | Logic Intelligence Technologies",
  description:
    "What personal data Logic Intelligence Technologies collects, why, how long it is kept, who helps us process it, and your rights under India's DPDP Act, 2023.",
  alternates: { canonical: "/privacy" },
};

const NAME = COMPANY.nameOnOneLine;

/** Category, what we collect, why, how long. */
const DATA_INVENTORY: [string, string, string, string][] = [
  ["Enquiries and consultations", "Name, email, phone or WhatsApp number, business name, what you need, budget and date wishes, and the time you book.", "To answer you, hold the call and make a quotation.", "24 months from the last contact, or earlier when you ask."],
  ["Website repair", "Website address, the fault, pictures and short recordings you send, hosting company, who looks after the website, and your permission with date and time. We never ask for a password.", "To find and repair the fault and to name the price. We enter your website only after your permission, with an invitation that you can take back.", "Pictures and recordings 90 days. The rest 24 months from the last contact, or earlier when you ask."],
  ["Your account and workspace", "Email address, name, picture, your role, and sign-in history (time, device, browser, city and a shortened network address).", "To sign you in, show you your own records only and protect the account.", "While the account is open. Sign-in history up to 3 years."],
  ["Client projects", "Your requirements, the onboarding form, texts, pictures and files, messages, corrections, support tickets, and the name you type when you accept a step.", "To build and hand over your project.", "While the project runs and afterwards, so that you can read it again, until you ask us to delete it. Records we must keep by law are listed below."],
  ["Quotations and agreements", "Names, contact details, the text and price you accept or sign, date and time, network (IP) address, browser and a SHA-256 fingerprint.", "To have a record of what was agreed, under the Information Technology Act, 2000.", "7 years."],
  ["Payments, invoices and receipts", "Order and invoice numbers, amounts, tax details, payment status and transaction numbers, payer name, and a fingerprint of the network address. Card numbers, UPI PINs and bank passwords are entered with the payment company and never reach us.", "To take payments, send invoices and receipts, make refunds and keep accounts.", "8 years, as tax rules ask."],
  ["Chats with our assistant", "Messages you send us on WhatsApp, Instagram or Telegram, your name or number there, the words of voice messages, and what we read from files you send.", "To answer you and to pass your question to a person.", "Until you ask us to delete them. Learning notes: see below."],
  ["Logic Super Intelligence", "Your chats and attached files, chat titles, settings and memories, usage counts, voice input turned into text, and your own AI provider key if you add one (stored encrypted).", "To give you the service, show your history and apply limits.", "While your account is open, or until you delete the item."],
  ["Businesses we write to", "Business name, website, public contact details and where we found them, notes and pictures of a fault we saw on the website, and the messages we sent.", "To tell a business about a problem or offer our services.", "Until you ask us to stop or delete it."],
  ["Visits and security", "Pages visited, the page you came from, country and device type (without cookies), error reports, and counts of requests from a network address.", "To see which pages work, find errors and stop misuse.", "Error and technical records are deleted after 90 days at the latest."],
];

const SHARED_WITH: [string, string][] = [
  ["Vercel", "Runs our website and measures page visits and speed without cookies."],
  ["Supabase", "Database, sign-in and file storage."],
  ["Cashfree Payments", "Handles online payments and refunds. It receives your name, email, phone number and the amount."],
  ["Zoho", "Our email."],
  ["Google", "Keeps our database copies, agreements, invoices and receipts in our Google Drive, and runs meetings and calendar entries. Google also answers in Logic Super Intelligence if you add your own Google key."],
  ["Meta and Telegram", "Carry the messages when you write to us on WhatsApp, Instagram or Telegram."],
  ["AI computing providers", "Run the AI models that read your question and write the answer. If you add your own key, your chosen provider receives your messages."],
  ["Upstash", "Counts requests for limits and runs timed jobs."],
  ["GitHub", "Runs our tests and timed jobs, including the weekly training run of our own models on text from which personal data was removed."],
];

export default function PrivacyPolicyPage() {
  return (
    <LegalFrame
      eyebrow="Your data"
      title="Privacy Policy"
      description="What we collect, why we need it, how long we keep it and what you can do about it."
    >
      <LegalSection title="1. Who we are">
        <p>
          {NAME}, {COMPANY.address}, runs {oneLineText("logicintelligencetechnologies.in")}, the client, staff and admin workspaces, its products and its
          messaging assistants. This policy follows the Digital Personal Data Protection Act, 2023 (DPDP Act) and the Information Technology Act, 2000.
        </p>
        <LegalBoxes
          items={[
            { title: "Our own purposes", text: "For enquiries, bookings, quotations, payments and accounts we decide why and how data is used." },
            {
              title: "Work for a client",
              text: (
                <>
                  When we run a system for a client, the client decides. We handle the data for the client under the{" "}
                  <LegalLink href="/dpa">Data Processing Addendum</LegalLink>.
                </>
              ),
            },
          ]}
        />
      </LegalSection>

      <div className="space-y-3">
        <h2 className="text-lg font-bold text-[#121826]">2. What we collect, why and how long</h2>
        <LegalTable head={["Data", "What we collect", "Why", "How long"]} rows={DATA_INVENTORY} />
        <p className="text-sm leading-relaxed">
          Entries we delete in our admin area stay in a bin for 30 days and are then gone. Paid invoices, receipts and signed agreements are kept as the law
          asks. See <LegalLink href="/data-retention">Data Retention</LegalLink> for copies and backups.
        </p>
      </div>

      <LegalSection title="3. Our assistant learns from finished chats">
        <p>From 1 January 2027 our assistant learns from finished chats on WhatsApp, Instagram and Telegram, to answer better.</p>
        <LegalList
          items={[
            "A program first removes names, numbers, addresses, passwords and other personal data. A program can miss something.",
            "Talks inside client projects and documents are never used.",
            "We tell you this in the first answer.",
            "Write “stop learning” in the chat and we switch it off for your chat. “Start learning” switches it on again. Write “forget this” and we do not learn from what you have written so far.",
            "We do not sell this data or give it to others for their own use, and no model of another company is trained with it.",
            "We keep the short notes without personal data until we delete them. The chats themselves are kept as before.",
          ]}
        />
        <p>
          Signed-in users of Logic Super Intelligence: your chats are used to train our own models only if you turn on “Use my chats to improve Logic Super
          Intelligence” in Settings. It is off at first and covers only what you write after you turn it on. Personal data is removed first. When you turn it
          off, the examples from your chats are removed at the next weekly run. When you rate a reply, you can also tick a box that lets us review that reply
          and its conversation; a reply you rate as good may then be used as an example.
        </p>
      </LegalSection>

      <LegalSection title="4. Who processes data for us">
        <p>We do not sell your data and we do not give it to advertisers. These companies process it so that our services work:</p>
        <LegalTable head={["Company", "What it does"]} rows={SHARED_WITH} />
        <p>Some of them process data outside India. We follow the limits that the DPDP Act sets for this.</p>
      </LegalSection>

      <LegalSection title="5. Your rights">
        <p>
          You can ask for a summary of your data, have it corrected or completed, withdraw your consent, have it erased where no law makes us keep it,
          complain, and name a person who acts for you if you cannot.
        </p>
        <p>
          Signed in, you can download your data and ask for deletion of your account in <LegalLink href="/settings/privacy">Settings › Logic history</LegalLink>.
          Otherwise write to <LegalLink href={`mailto:${COMPANY.supportEmail}`}>{COMPANY.supportEmail}</LegalLink> or{" "}
          <LegalLink href={`mailto:${COMPANY.email}`}>{COMPANY.email}</LegalLink>, or message {COMPANY.phone}. We answer {REPLY_TIME.enquiry} and finish a
          deletion request within 30 days.
        </p>
      </LegalSection>

      <LegalSection title="6. Children and people under 18">
        <p>
          Our accounts are for people aged 18 or older. A person under 18 may use them only when a parent or guardian agrees. We show no advertising. If you
          believe that a child gave us personal data without this agreement, write to {COMPANY.supportEmail} and we will delete it.
        </p>
      </LegalSection>

      <ProductLegalSection
        title="7. Our products"
        intro="These points explain the extra data that our products handle."
        items={[
          { product: "Groundline", href: "/groundline", text: <>The camera starts only when you press Start camera. A picture you take or upload is sent to our server only when you press Analyze, is passed to an AI model that reads pictures, and is not stored by Groundline after the answer. Do not include faces or documents that you do not want analysed.</> },
          { product: "Logic Voice", href: "/logicvoice", text: <>Logic Voice is set up for each client. What it stores and for how long is written in the client&apos;s agreement.</> },
          { product: "Logic Super Intelligence", href: "/logic/new", text: <>You need to sign in. You can stop saving new chats, delete all chats and export your data in Settings › Logic history. A key that you add is used only to send your own messages to that provider. See <LegalLink href="/ai-transparency">AI Transparency</LegalLink>.</> },
        ]}
      />

      <p className="text-sm">
        Related: <LegalLink href="/cookie-policy">Cookie Policy</LegalLink> · <LegalLink href="/security">Security</LegalLink> ·{" "}
        <LegalLink href="/contact">Contact us</LegalLink>
      </p>
    </LegalFrame>
  );
}
