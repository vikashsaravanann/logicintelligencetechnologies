import * as React from "react";
import { EmailButton } from "./components/email-button";
import { EmailBody, EmailContent, EmailGreeting, EmailMuted, EmailPicture } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout, type EmailFact } from "./components/email-layout";
import { EMAIL } from "./components/email-styles";

export interface ServiceOrderEmailProps { name?: string; title?: string; paragraphs?: string[]; facts?: EmailFact[]; picture?: string; button?: string; url?: string; number?: string }

/** Quotation, "repaired", reminder and stars for an order from the Leads Sheet or a chat. The button opens the customer's own page. */
export default function ServiceOrderEmail({
  name = "Sample Business team",
  title = "Website repair for Sample Business",
  paragraphs = ["Thank you for your answer. Here is the picture, what we do, and the price.", "You pay when the repair works, not before. You see all details on our page, and you start with one tap.", "Do you have a question? Just answer this email."],
  facts = [{ label: "Website", value: "sample.in" }, { label: "What is wrong", value: "The call button does not work" }, { label: "Time", value: "1 hour" }, { label: "Price", value: "₹999" }],
  picture,
  button = "Open the quotation",
  url = `${EMAIL.siteUrl}/order/sample`,
  number = "LIT-2026-1001",
}: ServiceOrderEmailProps) {
  return (
    <EmailLayout design="documents" preview={paragraphs[0]} eyebrow={number} title={title} facts={facts.length ? facts : undefined}>
      <EmailContent>
        <EmailGreeting name={name} />
        {paragraphs.map((p, i) => <EmailBody key={i}>{p}</EmailBody>)}
        {picture ? <EmailPicture src={picture} alt="Your website on a phone. The place is marked in red." href={url} width={260} /> : null}
        <EmailButton href={url} align="center">{button}</EmailButton>
        <EmailMuted center>The page belongs to you: please do not forward the link. You pay with UPI, card or net banking, and the invoice comes by email.</EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}
