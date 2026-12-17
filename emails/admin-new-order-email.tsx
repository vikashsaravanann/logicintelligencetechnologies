import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailHeader } from "./components/email-header";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailTitle, EmailBody, EmailInfoGrid, EmailInfoRow } from "./components/email-content";

export interface AdminNewOrderEmailProps {
  orderReference?: string;
  purposeLabel?: string;
  itemName?: string;
  amountPaid?: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  companyName?: string;
  paymentReference?: string;
  adminUrl?: string;
}

/** Internal alert: a client has paid online through Cashfree. */
export default function AdminNewOrderEmail({
  orderReference = "LIT-ORD-20261213-ABCD1234",
  purposeLabel = "Service starting plan",
  itemName = "Business Website — Starting Plan",
  amountPaid = "₹10,618.82",
  customerName = "Client name",
  customerEmail = "client@example.com",
  customerPhone = "+91 90000 00000",
  companyName,
  paymentReference = "Cashfree payment ID",
  adminUrl = "https://www.logicintelligencetechnologies.in/admin/orders",
}: AdminNewOrderEmailProps) {
  return (
    <EmailLayout
      template="B"
      brandLogo="lit"
      design="payment"
      preview={`New paid order ${orderReference} — ${amountPaid}`}
      heroHeadline="NEW PAID ORDER"
      heroScriptLine="Cashfree Settlement"
      heroCtaLabel="OPEN IN ADMIN"
      heroCtaHref={adminUrl}
      sectionScriptHeading="Order Ledger"
      envelopeSlip={{
        title: "ADMIN ORDER ALERT",
        rows: [
          { leftLabel: "Order Ref", leftValue: orderReference, rightLabel: "Amount Paid", rightValue: amountPaid },
          { leftLabel: "Customer", leftValue: customerName, rightLabel: "Purpose", rightValue: purposeLabel },
        ],
      }}
    >
      <EmailHeader subBrand="New paid order" />
      <EmailContent>
        <EmailTitle>New paid order</EmailTitle>
        <EmailBody>
          A client has paid online through Cashfree. The invoice and receipt have been sent to the client
          automatically. Review the order and start the next step.
        </EmailBody>
        <EmailInfoGrid>
          <EmailInfoRow label="Order" value={orderReference} />
          <EmailInfoRow label="Type" value={purposeLabel} />
          <EmailInfoRow label="Item" value={itemName} />
          <EmailInfoRow label="Amount paid" value={amountPaid} />
          <EmailInfoRow label="Client" value={companyName ? `${customerName} (${companyName})` : customerName} />
          <EmailInfoRow label="Email" value={customerEmail} />
          <EmailInfoRow label="Phone" value={customerPhone} />
          <EmailInfoRow label="Payment reference" value={paymentReference} isLast />
        </EmailInfoGrid>
        <EmailButton href={adminUrl}>Open in admin</EmailButton>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}
