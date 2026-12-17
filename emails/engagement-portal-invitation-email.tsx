import * as React from "react";
import { EmailLayout } from "./components/email-layout";
import { EmailHeader } from "./components/email-header";
import { EmailFooter } from "./components/email-footer";
import { EmailButton } from "./components/email-button";
import {
  EmailContent,
  EmailGreeting,
  EmailTitle,
  EmailBody,
  EmailMuted,
} from "./components/email-content";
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
      template="A"
      brandLogo="lit"
      design="workspace"
      preview={`Your confidential client portal for ${projectTitle} is ready.`}
      eyebrow={`Client Lifecycle Portal · ${engagementRef}`}
      heroTitle="Your Dedicated Project Portal Is Ready."
      photoOverlayCtaLabel="OPEN CLIENT PORTAL"
      photoOverlayCtaHref={portalUrl}
    >
      <EmailHeader subBrand="Client Lifecycle Portal" />
      <EmailContent>
        <EmailTitle>Your Client Lifecycle & Project Portal</EmailTitle>
        <EmailGreeting name={recipientName} />

        <EmailBody>
          Your dedicated client portal for <strong>{companyName}</strong> has been provisioned
          under engagement reference <code style={{ backgroundColor: EMAIL.colors.surfaceMuted, color: EMAIL.colors.primary, padding: "2px 6px", borderRadius: "4px", fontFamily: "monospace", fontWeight: 700 }}>{engagementRef}</code>.
        </EmailBody>

        {customMessage && (
          <div
            style={{
              margin: "16px 0",
              padding: "12px 16px",
              backgroundColor: EMAIL.colors.surfaceMuted,
              borderLeft: `3px solid ${EMAIL.colors.primary}`,
              borderRadius: "4px",
              fontSize: "13px",
              color: EMAIL.colors.inkPrimary,
              lineHeight: "1.5",
            }}
          >
            {customMessage}
          </div>
        )}

        <div
          style={{
            margin: "20px 0",
            padding: "18px 20px",
            backgroundColor: EMAIL.colors.surfaceMuted,
            borderRadius: "12px",
            border: `1px solid ${EMAIL.colors.border}`,
          }}
        >
          <div style={{ fontSize: "13px", fontWeight: "bold", color: EMAIL.colors.inkPrimary, marginBottom: "10px" }}>
            Engagement Details & Scope:
          </div>
          <table style={{ width: "100%", fontSize: "13px", color: EMAIL.colors.inkPrimary, borderCollapse: "collapse" }}>
            <tbody>
              <tr>
                <td style={{ padding: "4px 0", color: EMAIL.colors.body, width: "35%" }}>Organization:</td>
                <td style={{ padding: "4px 0", fontWeight: 600, color: EMAIL.colors.inkPrimary }}>{companyName}</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 0", color: EMAIL.colors.body }}>Project Scope:</td>
                <td style={{ padding: "4px 0", fontWeight: 600, color: EMAIL.colors.inkPrimary }}>{projectTitle}</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 0", color: EMAIL.colors.body }}>Portal Ref:</td>
                <td style={{ padding: "4px 0", fontWeight: 700, color: EMAIL.colors.primary, fontFamily: "monospace" }}>{engagementRef}</td>
              </tr>
              <tr>
                <td style={{ padding: "4px 0", color: EMAIL.colors.body }}>Governance:</td>
                <td style={{ padding: "4px 0", color: "#065F46" }}>9-step project portal</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div
          style={{
            margin: "20px 0",
            padding: "16px 20px",
            backgroundColor: "#FFFFFF",
            borderRadius: "12px",
            border: `1px solid ${EMAIL.colors.border}`,
          }}
        >
          <div style={{ fontSize: "13px", fontWeight: "bold", color: EMAIL.colors.inkPrimary, marginBottom: "8px" }}>
            What you can access inside your portal:
          </div>
          <ol style={{ margin: 0, paddingLeft: "18px", fontSize: "13px", color: EMAIL.colors.body, lineHeight: "1.6" }}>
            <li><strong>Requirements &amp; Quotation</strong> — Share your requirements, then review and accept the itemised quote.</li>
            <li><strong>Agreement</strong> — E-sign the service agreement, sealed with a verifiable SHA-256 hash.</li>
            <li><strong>Payments</strong> — Pay the 50% advance and the 50% balance online through Cashfree; invoices and receipts arrive by email instantly.</li>
            <li><strong>Onboarding &amp; Development</strong> — Secure intake, technical plan, sprint progress and change requests.</li>
            <li><strong>Delivery, Handover &amp; Support</strong> — Sign-off, code and account handover, then your maintenance plan.</li>
          </ol>
        </div>

        <div style={{ textAlign: "center", margin: "24px 0" }}>
          <EmailButton href={workspaceUrl}>Launch Client Workspace</EmailButton>
        </div>

        <div style={{ marginTop: "16px", padding: "14px 16px", backgroundColor: EMAIL.colors.surfaceMuted, borderRadius: "10px", border: `1px solid ${EMAIL.colors.border}`, fontSize: "12px", color: EMAIL.colors.body }}>
          <div style={{ marginBottom: "8px" }}>
            <strong style={{ color: EMAIL.colors.inkPrimary }}>Client Portal Workspace:</strong><br />
            <a href={workspaceUrl} style={{ color: EMAIL.colors.primary, wordBreak: "break-all", textDecoration: "underline" }}>
              {workspaceUrl}
            </a>
          </div>
          <div>
            <strong style={{ color: EMAIL.colors.inkPrimary }}>Your Project Portal:</strong><br />
            <a href={portalUrl} style={{ color: EMAIL.colors.link, wordBreak: "break-all", textDecoration: "underline" }}>
              {portalUrl}
            </a>
          </div>
        </div>

        <EmailMuted>
          Security notice: payments are taken only through our Cashfree checkout on logicintelligencetechnologies.in. We will never ask you to pay to a personal account. Logic Intelligence Technologies is registered under MSME UDYAM-TN-03-0345274.
        </EmailMuted>
      </EmailContent>
      <EmailFooter />
    </EmailLayout>
  );
}
