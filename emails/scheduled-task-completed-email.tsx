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
      template="B"
      brandLogo="logic-si"
      design="workspace"
      preview={`Scheduled task "${taskTitle}" finished inside Logic Super Intelligence.`}
      heroHeadline="TASK COMPLETE"
      heroScriptLine={taskTitle}
      heroCtaLabel="OPEN RESULT"
      heroCtaHref={conversationUrl}
      sectionScriptHeading="Autonomous Run"
      envelopeSlip={{
        title: "EXECUTION SUMMARY",
        rows: [
          { leftLabel: "Task", leftValue: taskTitle, rightLabel: "Status", rightValue: "Completed" },
          { leftLabel: "Engine", leftValue: "Logic Cadence 0.1", rightLabel: "Workspace", rightValue: "Synced" },
        ],
      }}
      envelopeFootnote="Configure task cadence or pause scheduled assistants anytime in Settings › Tasks."
    >
      <EmailContent>
        <EmailTitle>
          Task <EmailHighlight>Completed</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          Your scheduled task <strong>{taskTitle}</strong> finished running. {summaryLine}
        </EmailBody>
        <EmailButton href={conversationUrl}>Read Completed Output</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}
