import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import {
  EmailBody,
  EmailContent,
  EmailGreeting,
  EmailHighlight,
  EmailTitle,
} from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface ConsultationReminderEmailProps {
  recipientName?: string;
  slotLabel?: string;
  meetingLink?: string;
}

export default function ConsultationReminderEmail({
  recipientName = "Vikash",
  slotLabel = "Tomorrow at 11:00 AM IST",
  meetingLink = `${EMAIL.siteUrl}/settings#billing`,
}: ConsultationReminderEmailProps) {
  return (
    <EmailLayout
      template="B"
      brandLogo="lit"
      design="support"
      preview={`Reminder: Your ₹49 Engineering Consultation starts ${slotLabel}.`}
      heroHeadline="SESSION REMINDER"
      heroScriptLine={slotLabel}
      heroCtaLabel="OPEN SESSION DETAILS"
      heroCtaHref={meetingLink}
      sectionScriptHeading="Upcoming Call"
      envelopeSlip={{
        title: "CONSULTATION",
        rows: [
          { leftLabel: "Scheduled Time", leftValue: slotLabel, rightLabel: "Duration", rightValue: "45 Minutes" },
          { leftLabel: "Host Team", leftValue: "LIT Engineering", rightLabel: "Status", rightValue: "Confirmed" },
        ],
      }}
      envelopeFootnote="Need to adjust timing? Reschedule up to 2 hours prior from your Settings portal."
    >
      <EmailContent>
        <EmailTitle>
          Consultation <EmailHighlight>Reminder</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          Your upcoming ₹49 Architecture & Engineering Consultation with Logic Intelligence Technologies is scheduled for <strong>{slotLabel}</strong>.
        </EmailBody>
        <EmailButton href={meetingLink}>View Call Details</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}
