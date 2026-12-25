import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody } from "./components/email-content";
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
      brandLogo="lit"
      design="support"
      preview={`Reminder: your consultation starts ${slotLabel}.`}
      eyebrow="Consultation"
      title="Your consultation is coming up"
      facts={[
        { label: "Time", value: slotLabel },
        { label: "Status", value: "Confirmed" },
      ]}
      note="Does the time no longer suit you? Reply to this email."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>This is a short reminder of your consultation with Logic Intelligence Technologies: <strong>{slotLabel}</strong>.</EmailBody>
        <EmailButton href={meetingLink}>Join the Meeting</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}
