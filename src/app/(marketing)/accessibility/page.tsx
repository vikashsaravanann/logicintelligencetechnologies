import React from "react";
import type { Metadata } from "next";
import { LegalFrame, LegalSection, LegalBoxes, LegalLink } from "@/components/legal/LegalFrame";
import { ProductLegalSection } from "@/components/legal/ProductLegalSection";
import { COMPANY } from "@/config/company";
import { REPLY_TIME } from "@/config/reply-times";

export const metadata: Metadata = {
  title: "Accessibility Statement | Logic Intelligence Technologies",
  description:
    "How Logic Intelligence Technologies works on access for everybody, what is in place, what is not checked, and how to report a barrier.",
  alternates: { canonical: "/accessibility" },
};

const NAME = COMPANY.nameOnOneLine;

export default function AccessibilityPage() {
  return (
    <LegalFrame eyebrow="For everybody" title="Accessibility Statement" description="Our website should work with a keyboard, a screen reader and a small screen.">
      <LegalSection title="1. Our aim">
        <p>
          {NAME} aims at the Web Content Accessibility Guidelines (WCAG) 2.1, level AA. No outside audit has confirmed this yet, so some pages may still
          have barriers.
        </p>
      </LegalSection>

      <LegalSection title="2. What we do">
        <LegalBoxes
          items={[
            { title: "Readable text", text: "Dark text on light surfaces, and layouts that adjust to small and large screens." },
            { title: "Keyboard", text: "Links, buttons and fields can be reached with the keyboard. A link at the start of the page jumps to the content. Menus close with the Escape key." },
            { title: "Screen readers", text: "Headings, labelled fields and named regions, and messages when something is loading or has been sent." },
            { title: "Less motion", text: "When your device asks for reduced motion, many animations are shortened or replaced by a simple fade." },
          ]}
        />
      </LegalSection>

      <LegalSection title="3. Tell us about a barrier">
        <p>
          Write to <LegalLink href={`mailto:${COMPANY.supportEmail}`}>{COMPANY.supportEmail}</LegalLink> or call {COMPANY.phone}. Say which page and what
          did not work. We answer {REPLY_TIME.enquiry}. You can also ask for a contract, invoice or other document in another format.
        </p>
      </LegalSection>

      <ProductLegalSection
        title="4. Our products"
        items={[
          { product: "Groundline", href: "/groundline", text: <>You can upload a picture instead of using the camera. Results are shown as text.</> },
          { product: "Logic Voice", href: "/logicvoice", text: <>It is set up for each client. Tell us your needs before the setup, for example typing in place of speaking.</> },
          { product: "Logic Super Intelligence", href: "/logic/new", text: <>Enter sends and Shift with Enter makes a new line. Settings › Appearance changes the chat text size and message spacing and can reduce motion.</> },
        ]}
      />

      <p className="text-sm">
        Related: <LegalLink href="/privacy">Privacy Policy</LegalLink> · <LegalLink href="/support">Support</LegalLink>
      </p>
    </LegalFrame>
  );
}
