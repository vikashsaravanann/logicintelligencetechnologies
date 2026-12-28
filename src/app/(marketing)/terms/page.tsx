import React from "react";
import type { Metadata } from "next";
import { LegalFrame, LegalSection, LegalList, LegalBoxes, LegalLink } from "@/components/legal/LegalFrame";
import { ProductLegalSection } from "@/components/legal/ProductLegalSection";
import { COMPANY } from "@/config/company";
import { CONSULTATION_FEE_PAISE, formatPaise } from "@/config/catalog";
import { GST_STATUS_NOTE } from "@/config/tax";
import { CONSENT, REPAIR_TERMS } from "@/config/website-intake";
import { REPAIR_PATH, REPAIR_PAY_AFTER_BELOW_PAISE } from "@/config/website-repair";
import { oneLineText } from "@/lib/brand-name";

export const metadata: Metadata = {
  title: "Terms of Service | Logic Intelligence Technologies",
  description:
    "Terms for working with Logic Intelligence Technologies: prices, payments, projects, website repairs, electronic agreements, ownership and liability.",
  alternates: { canonical: "/terms" },
};

const NAME = COMPANY.nameOnOneLine;

export default function TermsOfServicePage() {
  return (
    <LegalFrame eyebrow="Rules of working together" title="Terms of Service" description="The rules for using our website, buying our services and using our products.">
      <LegalSection title="1. Who these terms are between">
        <p>
          These terms are an agreement between you and {NAME}, {COMPANY.address}. They cover our website, your client workspace, our services, our products
          (Health Care, Logic Voice, Groundline, Campus Drivers and Logic Super Intelligence) and our messaging assistants. A signed agreement for your
          project comes first where it says something else.
        </p>
      </LegalSection>

      <LegalSection title="2. What we do">
        <LegalList
          items={[
            "Websites, online shops, web and mobile apps and business software.",
            "Repairs of existing websites.",
            "AI assistants and chatbots for WhatsApp, Instagram, Messenger, Discord and Telegram.",
            "Maintenance plans and our own software products.",
          ]}
        />
        <p>
          A website or software project runs inside your client workspace in nine steps, described in the{" "}
          <LegalLink href="/delivery-policy">Service Delivery Policy</LegalLink>.
        </p>
      </LegalSection>

      <LegalSection title="3. Prices and payments">
        <LegalList
          items={[
            "Published prices are starting prices. The price of your work is fixed in your written quotation.",
            <>A consultation costs {formatPaise(CONSULTATION_FEE_PAISE)}, paid when you book.</>,
            "A project is paid in two halves: one before the work starts and one after you accept the delivery, before the handover.",
            "Every online payment has its own page on our website. You enter card or UPI details with the company that handles the payment. We do not store them and never ask for your PIN.",
            oneLineText("An invoice and a receipt are sent by email when the payment is confirmed."),
            <>{GST_STATUS_NOTE}.</>,
            <>Refunds follow the <LegalLink href="/refund-policy">Refund Policy</LegalLink>.</>,
          ]}
        />
      </LegalSection>

      <LegalSection title="4. Website repairs">
        <p>
          Repairs from our <LegalLink href={REPAIR_PATH}>repair price list</LegalLink> have a fixed price. Below{" "}
          {formatPaise(REPAIR_PAY_AFTER_BELOW_PAISE)} you pay when the repair works. From that amount on you pay half before the start and half when it works.
        </p>
        <LegalBoxes items={REPAIR_TERMS.map((t) => ({ title: t.title, text: oneLineText(t.text) }))} />
        <p>
          Before we get access you tick this sentence: “{oneLineText(CONSENT)}” We never ask for a password: you invite us. The repair time starts when we
          have access. After the work we ask you to take our access back.
        </p>
      </LegalSection>

      <LegalSection title="5. Electronic acceptance and agreements">
        <p>
          Indian law recognises electronic contracts (section 10A of the Information Technology Act, 2000, and the Indian Contract Act, 1872). You accept a
          quotation, sign an agreement and accept a delivery on our website. We record the name you type, the time and technical details such as your network
          address. Signed documents carry a SHA-256 fingerprint that you can check on the <LegalLink href="/verify">Verify page</LegalLink>. Only accept or
          sign if you are allowed to do so for your business.
        </p>
      </LegalSection>

      <LegalSection title="6. Who owns what">
        <LegalBoxes
          items={[
            { title: "Your work", text: "When the final payment has been received, the rights in the code, designs and documents made for your project pass to you. Your business data and content always stay yours." },
            { title: "Our tools", text: "We keep the rights in our own products, tools, general building blocks and brand. Open-source parts keep their own licences." },
          ]}
        />
      </LegalSection>

      <LegalSection title="7. AI answers">
        <p>
          AI can be wrong or incomplete. It does not give legal, medical, financial or tax advice. Check important results yourself before you act on them.
          See <LegalLink href="/ai-transparency">AI Transparency</LegalLink>.
        </p>
      </LegalSection>

      <LegalSection title="8. What is not allowed">
        <p>
          Do not scrape our website, try stolen passwords, test our systems without written permission, copy our products by reverse engineering or get
          around our limits. See the <LegalLink href="/acceptable-use">Acceptable Use Policy</LegalLink>. We may limit or close access after misuse.
        </p>
      </LegalSection>

      <LegalSection title="9. Liability, disputes and law">
        <p>
          Neither side is liable for indirect loss. Our total liability for a project is limited to the amount you paid us under its agreement. This does
          not limit any liability that the law does not allow to be limited.
        </p>
        <p>
          The laws of India apply. We first try to solve a dispute by talking. A signed project agreement says how a dispute is decided after that
          (arbitration in Coimbatore). Other disputes belong to the courts of Coimbatore, Tamil Nadu.
        </p>
      </LegalSection>

      <ProductLegalSection
        title="10. Product terms"
        items={[
          { product: "Groundline", href: "/groundline", text: <>Groundline shows how visual AI can work with a person in control. Check every field against the picture. It does not buy, submit forms or act on other websites. Use only pictures you have the right to share.</> },
          { product: "Logic Voice", href: "/logicvoice", text: <>Logic Voice is set up for an organisation under a separate agreement. You are responsible for the actions you approve.</> },
          { product: "Logic Super Intelligence", href: "/logic/new", text: <>You need an account. Usage limits apply and may change. Paid plans run for 30 days and do not renew by themselves. If you use your own provider key, that provider&apos;s terms and charges apply.</> },
        ]}
      />
    </LegalFrame>
  );
}
