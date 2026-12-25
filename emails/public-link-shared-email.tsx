import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailInfoGrid, EmailInfoRow } from "./components/email-content";
import { EMAIL } from "./components/email-styles";

export interface PublicLinkSharedEmailProps {
  recipientName?: string;
  chatTitle?: string;
  shareUrl?: string;
  createdAt?: string;
}

export default function PublicLinkSharedEmail({
  recipientName = "Vikash",
  chatTitle = "Architecture Specification Draft",
  shareUrl = `${EMAIL.siteUrl}/logic`,
  createdAt = "Just now",
}: PublicLinkSharedEmailProps) {
  return (
    <EmailLayout
      brandLogo="logic-si"
      design="workspace"
      preview={`Public read-only snapshot created for "${chatTitle}".`}
      eyebrow="Shared Link"
      title="Your shared link is ready"
      note="You can remove this link at any time in Settings, Shared Links."
      action={{ label: "Open the Shared Link", href: shareUrl }}
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Your link to <strong>{chatTitle}</strong> is ready. Everyone who has the link can read this copy. Your workspace stays private.</EmailBody>
        <EmailInfoGrid>
          <EmailInfoRow label="Conversation" value={chatTitle} />
          <EmailInfoRow label="Link" value={shareUrl} />
          <EmailInfoRow label="Created" value={createdAt} />
        </EmailInfoGrid>
        <EmailButton href={`${EMAIL.siteUrl}/settings#public-keys`}>Manage Shared Links</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}
