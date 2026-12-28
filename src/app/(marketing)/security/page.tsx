import React from "react";
import type { Metadata } from "next";
import { LegalFrame, LegalSection, LegalList, LegalBoxes, LegalLink } from "@/components/legal/LegalFrame";
import { ProductLegalSection } from "@/components/legal/ProductLegalSection";
import { COMPANY } from "@/config/company";
import { REPLY_TIME } from "@/config/reply-times";
import { oneLineText } from "@/lib/brand-name";

export const metadata: Metadata = {
  alternates: { canonical: "/security" },
  title: "Security | Logic Intelligence Technologies",
  description: "How Logic Intelligence Technologies protects your data: encryption, access control, checks, AI training choices, and how to report a weakness.",
};

const NAME = COMPANY.nameOnOneLine;

const MEASURES = [
  { title: "Encryption", text: "Pages and interfaces are served over HTTPS. Our hosting providers encrypt the database and file storage. Provider keys that you save in Logic Super Intelligence are encrypted again with AES-256-GCM." },
  { title: "Access control", text: "Accounts have roles, and the server checks them. Database rules stop one account from reading the records of another." },
  { title: "Sign-in", text: "Sessions are checked on the server. Email codes confirm an address. You can see your sign-in history in Settings." },
  { title: "Limits for requests", text: "Forms, sign-in and interfaces accept only a limited number of requests in a given time." },
  { title: "Private files", text: "Private downloads use links that expire. Agreements carry a SHA-256 fingerprint that you can check on our Verify page." },
  { title: "Keys and records", text: "Keys of our services stay on the server. Important admin actions are written to a log with time and person." },
  { title: "Checks of our code", text: "Automatic tests and a search for leaked keys run on changes to our main code. Software packages are checked for known weaknesses every week." },
  { title: "Backups", text: "A copy of the database is saved every week." },
];

export default function SecurityPage() {
  return (
    <LegalFrame eyebrow="Security" title="How we protect your data" description="What we do to keep your data safe, what we do not claim, and how to tell us about a problem.">
      <LegalSection title="1. What we do">
        <p>{NAME} protects data in these ways.</p>
        <LegalBoxes items={MEASURES} />
      </LegalSection>

      <LegalSection title="2. What we do not claim">
        <p>We hold no security certificate such as ISO 27001 or SOC 2. No system is fully safe, and we do not promise that.</p>
        <p>
          For repairs and projects you invite us into your systems. We never ask for a password, and you can take the access back. Our AI training choices
          are explained in <LegalLink href="/ai-transparency">AI Transparency</LegalLink>.
        </p>
      </LegalSection>

      <LegalSection title="3. How we contact you">
        <p>Some people pretend to be software companies. Use this list to check a message.</p>
        <LegalBoxes
          items={[
            {
              title: "We will",
              text: (
                <LegalList
                  items={[
                    "Email you only from addresses that end in @logicintelligencetechnologies.in.",
                    `Call or WhatsApp you only from ${COMPANY.phone}.`,
                    "Send payment links that open a page on logicintelligencetechnologies.in.",
                  ].map(oneLineText)}
                />
              ),
            },
            {
              title: "We will never",
              text: (
                <LegalList
                  items={[
                    "Ask for your password, one-time code, card number, CVV or UPI PIN.",
                    "Ask you to pay into a personal bank account or UPI ID.",
                    "Offer prizes in exchange for payment details.",
                    "Ask you to install a remote access app to repair a payment.",
                  ]}
                />
              ),
            },
          ]}
        />
      </LegalSection>

      <LegalSection title="4. Have you found a weakness?">
        <p>
          Tell us directly and privately at{" "}
          <LegalLink href={`mailto:${COMPANY.adminEmail}?subject=Security%20report`}>{COMPANY.adminEmail}</LegalLink>. We answer {REPLY_TIME.enquiry}.
          Please do not test on the data of other people.
        </p>
      </LegalSection>

      <ProductLegalSection
        title="5. Product security"
        items={[
          { product: "Groundline", href: "/groundline", text: <>Pictures are checked for type and size in the browser and again on the server, requests are limited, and model keys never reach the browser. Treat every result as information to check.</> },
          { product: "Logic Voice", href: "/logicvoice", text: <>Its protections are described on the page <LegalLink href="/logicvoice/security">Logic Voice security</LegalLink>.</> },
          { product: "Logic Super Intelligence", href: "/logic/new", text: <>Database rules let only you read your conversations. Your own provider keys are encrypted on the server, only the last four characters are shown, and the key is not sent back to the browser.</> },
        ]}
      />
    </LegalFrame>
  );
}
