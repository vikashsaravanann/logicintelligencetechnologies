import React from "react";
import type { Metadata } from "next";
import { LegalFrame, LegalSection, LegalList, LegalLink } from "@/components/legal/LegalFrame";
import { ProductLegalSection } from "@/components/legal/ProductLegalSection";
import { COMPANY } from "@/config/company";

export const metadata: Metadata = {
  title: "Acceptable Use Policy | Logic Intelligence Technologies",
  description:
    "What is not allowed on the products, messaging assistants and programming interfaces of Logic Intelligence Technologies, and how to report misuse.",
  alternates: { canonical: "/acceptable-use" },
};

const NAME = COMPANY.nameOnOneLine;

export default function AcceptableUsePolicyPage() {
  return (
    <LegalFrame eyebrow="Safe use" title="Acceptable Use Policy" description="What you must not do with our website, products, assistants and programming interfaces.">
      <LegalSection title="1. Who this applies to">
        <p>
          Everybody who uses the website, workspaces, products, messaging assistants or programming interfaces of {NAME}.
        </p>
      </LegalSection>

      <LegalSection title="2. Not allowed">
        <LegalList
          items={[
            "Spam, phishing or misleading marketing, also through assistants on WhatsApp, Instagram, Messenger, Discord or Telegram. The rules of those services apply too.",
            "Pretending to be another person, or copying somebody's voice.",
            "Scraping, trying stolen passwords, testing for weaknesses without written permission, or getting around limits.",
            "Illegal content, harmful software, or medical prescribing without a qualified person who checks it.",
            "Entering personal data of other people without a lawful reason.",
          ]}
        />
      </LegalSection>

      <LegalSection title="3. What happens and how to report">
        <p>
          We may limit, suspend or close keys, accounts and workspaces that break these rules, and we may report offences to the authorities. Report misuse
          to <LegalLink href={`mailto:${COMPANY.supportEmail}`}>{COMPANY.supportEmail}</LegalLink>.
        </p>
      </LegalSection>

      <ProductLegalSection
        title="4. Our AI products"
        items={[
          { product: "Groundline", href: "/groundline", text: <>Do not upload pictures of other people without their consent, identity documents, payment cards or medical records. Do not try to get around its refusal of medical and electrical repair requests.</> },
          { product: "Logic Voice", href: "/logicvoice", text: <>Do not record people without their knowledge, and do not approve actions that you have not read.</> },
          { product: "Logic Super Intelligence", href: "/logic/new", text: <>Do not use it to create harmful software, spam, harassment, impersonation or content that breaks Indian law. Do not try to extract hidden instructions, get around limits or resell access. Automated use needs our written permission.</> },
        ]}
      />

      <p className="text-sm">
        Related: <LegalLink href="/terms">Terms of Service</LegalLink> · <LegalLink href="/security">Security</LegalLink>
      </p>
    </LegalFrame>
  );
}
