import React from "react";
import type { Metadata } from "next";
import { LegalFrame, LegalSection, LegalList, LegalBoxes, LegalLink } from "@/components/legal/LegalFrame";
import { COMPANY } from "@/config/company";
import { CONSULTATION_FEE_PAISE, formatPaise } from "@/config/catalog";
import { REPLY_TIME } from "@/config/reply-times";
import { SUPPORT_DAYS } from "@/config/website-intake";
import { REPAIR_PATH, REPAIR_PAY_AFTER_BELOW_PAISE } from "@/config/website-repair";
import { oneLineText } from "@/lib/brand-name";

export const metadata: Metadata = {
  title: "Refund and Cancellation Policy | Logic Intelligence Technologies",
  description:
    "When you can cancel and what is refunded for consultations, website repairs, starting plans, projects and maintenance plans.",
  alternates: { canonical: "/refund-policy" },
};

const NAME = COMPANY.nameOnOneLine;
const FEE = formatPaise(CONSULTATION_FEE_PAISE);

export default function RefundPolicyPage() {
  return (
    <LegalFrame eyebrow="Money back" title="Refund and Cancellation Policy" description="When you can cancel, what is refunded and how the money reaches you.">
      <LegalSection title="1. What this covers">
        <p>
          Everything you buy from {NAME} (MSME Udyam {COMPANY.registration.msmeUdyamNumber}). A refund goes back the way you paid.
        </p>
      </LegalSection>

      <LegalSection title="2. By kind of purchase">
        <LegalBoxes
          items={[
            { title: `${FEE} consultation`, text: `You can move your time at no extra cost up to 12 hours before it starts. Cancel at least 12 hours before and the ${FEE} is refunded in full. If we cancel or cannot hold the call, you choose a full refund or a new time. A call that has taken place is not refunded.` },
            {
              title: "Website repairs",
              text: (
                <>
                  Below {formatPaise(REPAIR_PAY_AFTER_BELOW_PAISE)} you pay only when the repair works. Larger repairs are paid half before the start. If we
                  cannot repair the fault, you pay nothing and a paid half comes back in full. If the same fault comes back within {SUPPORT_DAYS} days, we
                  repair it again without a new invoice. See the <LegalLink href={REPAIR_PATH}>repair price list</LegalLink>.
                </>
              ),
            },
            { title: "Starting plans paid online", text: "Cancel in writing before the kickoff call and before any work starts, and we refund the full amount. After the kickoff, we refund only work that has not started." },
            { title: "Projects with a quotation", text: "Your signed agreement applies. Cancel before the work of a payment starts and that payment is refunded. Work that was delivered and accepted is not refunded." },
            { title: "Logic Super Intelligence plans", text: "A plan is paid for 30 days at a time. Cancel any time before the next payment date and the plan keeps working to the end of the days you have paid for, which are not refunded. If the plan never worked for you and we cannot put it right, write to us within 7 days of the payment and we refund that payment in full." },
            { title: "Maintenance plans", text: "Cancel any time before the next billing date. Cover continues to the end of the paid period, which is not refunded. An annual plan cancelled within 7 days of payment, with no work done, is refunded in full." },
          ]}
        />
      </LegalSection>

      <LegalSection title="3. Quality and payment errors">
        <LegalList
          items={[
            "Work that misses the agreed acceptance points is corrected first, without extra charge. If it still misses them, you can choose a refund in proportion or a credit for that part.",
            "If you were charged twice or more than the order amount, the extra amount is refunded in full.",
            "Money taken for a payment that then fails is normally returned by your bank or payment service, usually within 5 to 7 business days.",
          ]}
        />
      </LegalSection>

      <LegalSection title="4. How to ask">
        <p>
          Write to <LegalLink href={`mailto:${COMPANY.email}`}>{COMPANY.email}</LegalLink> or message {COMPANY.phone} with your order number or invoice
          number. We answer {REPLY_TIME.enquiry}. {oneLineText("We start an approved refund within 5 to 7 business days.")} When the money shows in your
          account depends on your bank.
        </p>
      </LegalSection>

      <p className="text-sm">
        Related: <LegalLink href="/terms">Terms of Service</LegalLink> · <LegalLink href="/maintenance/plans">Maintenance Plans</LegalLink> ·{" "}
        <LegalLink href="/support">Support</LegalLink>
      </p>
    </LegalFrame>
  );
}
