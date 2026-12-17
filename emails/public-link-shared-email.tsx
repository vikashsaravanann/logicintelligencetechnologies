import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailButton } from "./components/email-button";
import {
  EmailBody,
  EmailContent,
  EmailGreeting,
  EmailHighlight,
  EmailInfoGrid,
  EmailInfoRow,
  EmailTitle,
} from "./components/email-content";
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
      template="A"
      brandLogo="logic-si"
      design="workspace"
      preview={`Public read-only snapshot created for "${chatTitle}".`}
      eyebrow="Logic Super Intelligence · Shared Snapshot"
      heroTitle="Your shared link is live."
      heroCaption="Anyone with this snapshot link can read and continue from a copy without seeing your private workspace."
      photoOverlayTitle="Snapshot Live"
      photoOverlaySubtitle={chatTitle}
      photoOverlayCopy="Revoke any public snapshot anytime from Settings › Public Keys & Shared Links."
      photoOverlayCtaLabel="OPEN LINK"
      photoOverlayCtaHref={shareUrl}
    >
      <EmailContent>
        <EmailTitle>
          Shared Link <EmailHighlight>Published</EmailHighlight>
        </EmailTitle>
        <EmailGreeting name={recipientName} />
        <EmailBody>
          A read-only public snapshot link was created for <strong>{chatTitle}</strong>.
        </EmailBody>
        <EmailInfoGrid>
          <EmailInfoRow label="Conversation" value={chatTitle} />
          <EmailInfoRow label="Share URL" value={shareUrl} />
          <EmailInfoRow label="Published" value={createdAt} />
        </EmailInfoGrid>
        <EmailButton href={`${EMAIL.siteUrl}/settings#public-keys`}>Manage Shared Links</EmailButton>
      </EmailContent>
    </EmailLayout>
  );
}
