import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface ScheduledTaskCompletedEmailProps {
  recipientName?: string;
  taskTitle?: string;
  summaryLine?: string;
  conversationUrl?: string;
}

export default function ScheduledTaskCompletedEmail({
  recipientName = "Vikash",
  taskTitle = "Daily Intelligence Digest",
  summaryLine = "Completed web verification and compiled structured findings cleanly.",
  conversationUrl = `${EMAIL.siteUrl}/logic`,
}: ScheduledTaskCompletedEmailProps) {
  return (
    <EmailLayout
      brandLogo="logic-si"
      design="workspace"
      preview={`Scheduled task "${taskTitle}" finished inside Logic Super Intelligence.`}
      eyebrow="Scheduled Task"
      title="Your task is complete"
      facts={[
        { label: "Task", value: taskTitle },
        { label: "Status", value: "Completed" },
        { label: "Model", value: "Logic Core 1.0" },
      ]}
      note="You can change or pause your tasks in Settings, Tasks."
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Your task <strong>{taskTitle}</strong> is complete. {summaryLine}</EmailBody>
        <EmailButton href={conversationUrl}>Read the Result</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}
