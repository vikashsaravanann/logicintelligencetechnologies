import React from "react";
import type { Metadata } from "next";
import { LegalFrame, LegalSection, LegalList, LegalBoxes, LegalLink } from "@/components/legal/LegalFrame";
import { COMPANY } from "@/config/company";
import { formatPaise, MAINTENANCE_TIERS } from "@/config/catalog";
import { SUPPORT_HOURS } from "@/config/support-levels";
import { SUPPORT_DAYS } from "@/config/website-intake";
import { REPAIR_PATH, REPAIR_PAY_AFTER_BELOW_PAISE } from "@/config/website-repair";
import { oneLineText } from "@/lib/brand-name";

export const metadata: Metadata = {
  title: "Service Delivery Policy | Logic Intelligence Technologies",
  description:
    "How Logic Intelligence Technologies delivers projects in nine steps, how fast we answer, how changes and acceptance work, and how website repairs run.",
  alternates: { canonical: "/delivery-policy" },
};

const NAME = COMPANY.nameOnOneLine;

/** The nine steps as they stand in the client workspace. */
const STEPS: { title: string; text: string }[] = [
  { title: "Requirements", text: "You send one form with what you need." },
  { title: "Quotation", text: "You receive a quotation with the price and time, then accept it or ask for a change." },
  { title: "Agreement", text: "You sign the agreement on the website." },
  { title: "Advance payment", text: "You pay the first half." },
  { title: "Onboarding", text: "You send contact, texts, pictures and access in one form, never a password. You start the plan of work." },
  { title: "Development", text: "We build. You see the progress and can write to us." },
  { title: "Delivery and acceptance", text: "You check the result, then accept it or ask for a change." },
  { title: "Final payment", text: "You pay the second half." },
  { title: "Handover and support", text: "You receive what belongs to you and confirm it." },
];

const RESPONSE = Object.values(MAINTENANCE_TIERS)
  .map((t) => `${t.name}: ${t.response.replace(/^Reply /, "reply ")}`)
  .join(". ");

export default function DeliveryPolicyPage() {
  return (
    <LegalFrame eyebrow="How we deliver" title="Service Delivery Policy" description="What happens after you order, how fast we answer and when the work becomes yours.">
      <LegalSection title="1. The nine steps of a project">
        <p>
          A website or software project of {NAME} runs in your client workspace. Your signed agreement comes first; this page covers what it does not say. A
          project that starts from a quotation you already accepted begins at step 3.
        </p>
        <LegalBoxes items={STEPS.map((s, i) => ({ title: `${i + 1}. ${oneLineText(s.title)}`, text: oneLineText(s.text) }))} />
      </LegalSection>

      <LegalSection title="2. Times, changes and acceptance">
        <LegalList
          items={[
            "Starting plans paid online begin with a kickoff call within 2 business days of payment. Quoted projects start after the advance payment, on the dates agreed.",
            `We answer messages about a running project within 1 business day (${SUPPORT_HOURS}). ${RESPONSE}.`,
            "Revision rounds are written in your quotation. New features or changes to the agreed scope are priced and agreed before we work on them.",
            "Your agreement says how long you have to check a delivery. In our standard agreement it is seven days, and if we hear nothing in that time the delivery counts as accepted. We correct what misses the acceptance points without extra charge.",
            "Defects in the delivered work are corrected without extra charge for 30 days after the handover, or longer if your agreement says so. This does not cover changes made by others, failures of other companies' services or new features.",
            "If we expect to miss an agreed date, we tell you before it, with the reason and a new date. Waiting for your content, access or approval moves the dates by the same time.",
            "When the final payment has been received, the rights in the custom work pass to you. We keep our own products and reusable tools.",
          ]}
        />
      </LegalSection>

      <LegalSection title="3. Website repairs">
        <p>
          Repairs from our <LegalLink href={REPAIR_PATH}>repair price list</LegalLink> do not go through the nine steps. We name the fault and the fixed price.
          You give permission with a tick and invite us; we never ask for a password. The repair time starts when we have access. Below{" "}
          {formatPaise(REPAIR_PAY_AFTER_BELOW_PAISE)} you pay when the repair works; from that amount on, half before and half after. If it is not repaired,
          you pay nothing. We ask you before the work gets bigger. {SUPPORT_DAYS} days of support for the same fault are included. At the end we ask you to
          take our access back.
        </p>
      </LegalSection>

      <p className="text-sm">
        Related: <LegalLink href="/refund-policy">Refund Policy</LegalLink> · <LegalLink href="/terms">Terms of Service</LegalLink> ·{" "}
        <LegalLink href="/book-consultation">Book a consultation</LegalLink>
      </p>
    </LegalFrame>
  );
}
