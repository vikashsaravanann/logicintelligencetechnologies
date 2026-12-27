import * as React from "react";
import { EmailButton } from "./components/email-button";
import { EmailContent, EmailGreeting, EmailBody, EmailNotice, EmailCard, EmailStepList } from "./components/email-content";
import { EmailFooter } from "./components/email-footer";
import { EmailLayout } from "./components/email-layout";
import { EMAIL } from "./components/email-styles";

export interface EngagementPortalInvitationEmailProps {
  recipientName?: string;
  companyName?: string;
  projectTitle?: string;
  engagementRef?: string;
  portalUrl?: string;
  workspaceUrl?: string;
  customMessage?: string;
}

export default function EngagementPortalInvitationEmail({
  recipientName = "Client Partner",
  companyName = "Your Organization",
  projectTitle = "Enterprise AI & Cloud Infrastructure Architecture",
  engagementRef = "ENG-2026-LIT-SAMPLE",
  portalUrl = `${EMAIL.siteUrl}/engagement/${engagementRef}`,
  workspaceUrl = `${EMAIL.siteUrl}/client/login?ref=${engagementRef}`,
  customMessage,
}: EngagementPortalInvitationEmailProps) {
  return (
    <EmailLayout
      brandLogo="lit"
      design="workspace"
      preview={`Your client portal for ${projectTitle} is ready.`}
      eyebrow="Client Portal"
      title="Your client portal is ready"
      facts={[
        { label: "Organization", value: companyName },
        { label: "Project Reference", value: engagementRef },
      ]}
    >
      <EmailContent>
        <EmailGreeting name={recipientName} />
        <EmailBody>Your private client portal for <strong>{projectTitle}</strong> is ready. You find everything about your project there.</EmailBody>
        {customMessage ? <EmailCard title="A note from us">{customMessage}</EmailCard> : null}
        <EmailButton href={portalUrl} align="center">Open Project Portal</EmailButton>
        <EmailButton href={workspaceUrl} variant="secondary" align="center">Sign In to Client Workspace</EmailButton>
        <EmailCard title="What you can do there">
          <EmailStepList
            steps={[
              { title: "Requirements and quotation", desc: "Tell us what you need, then read and accept the quotation." },
              { title: "Agreement", desc: "Sign the agreement online." },
              { title: "Payments", desc: "Pay 50% before the start and 50% before the handover. Invoices and receipts come by email." },
              { title: "Onboarding and development", desc: "Give us the details, follow the progress and ask for changes." },
              { title: "Delivery and support", desc: "Accept the result, receive the code and the accounts, and choose a maintenance plan." },
            ]}
          />
        </EmailCard>
        <EmailNotice title="Safe payments">You pay only on our secure payment page from logicintelligencetechnologies.in. We never ask you to pay to a personal account.</EmailNotice>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}
