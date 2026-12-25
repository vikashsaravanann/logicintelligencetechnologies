import * as React from "react";
import { OPERATIONAL_NOTICE_PREVIEWS } from "@/emails/operational-notice-previews";
import { render } from "@react-email/components";

// Template Imports
import AdminGenericEmail from "@/emails/admin-generic-email";
import BroadcastEmail from "@/emails/broadcast-email";
import ChecklistDownloadEmail from "@/emails/checklist-download-email";
import ChecklistSubmissionEmail from "@/emails/checklist-submission-email";
import EnterpriseChecklistAdminAlertEmail from "@/emails/enterprise-checklist-admin-alert-email";
import EnterpriseChecklistInvitationEmail from "@/emails/enterprise-checklist-invitation-email";
import EnterpriseChecklistSubmissionReceiptEmail from "@/emails/enterprise-checklist-submission-receipt-email";
import InvoiceEmail from "@/emails/invoice-email";
import JobApplicationEmail from "@/emails/job-application-email";
import LeadConfirmationEmail from "@/emails/lead-confirmation-email";
import LoginNotificationEmail from "@/emails/login-notification-email";
import MaintenanceRenewalEmail from "@/emails/maintenance-renewal-email";
import NewLeadNotificationEmail from "@/emails/new-lead-notification-email";
import NewsletterConfirmationEmail from "@/emails/newsletter-confirmation-email";
import NewsletterDoubleOptinEmail from "@/emails/newsletter-double-optin-email";
import OutreachSequenceEmail from "@/emails/outreach-sequence-email";
import PasswordResetEmail from "@/emails/password-reset-email";
import PaymentReceivedEmail from "@/emails/payment-received-email";
import PaymentVerifiedDualDocumentEmail from "@/emails/payment-verified-dual-document-email";
import ProjectDeliveredEmail from "@/emails/project-delivered-email";
import ProjectKickoffEmail from "@/emails/project-kickoff-email";
import ProposalSentEmail from "@/emails/proposal-sent-email";
import TestimonialRequestEmail from "@/emails/testimonial-request-email";
import WeeklyRecognitionEmail from "@/emails/weekly-recognition-email";
import WelcomeEmail from "@/emails/welcome-email";
import OnboardingInvitationEmail from "@/emails/onboarding-invitation-email";
import QuotationEmail from "@/emails/quotation-email";
import ConsultationBookingConfirmationEmail from "@/emails/consultation-booking-confirmation-email";
import ConsultationRegistrationReceivedEmail from "@/emails/consultation-registration-received-email";
import EngagementPortalInvitationEmail from "@/emails/engagement-portal-invitation-email";
import StageApprovedClientEmail from "@/emails/stage-approved-client-email";
import StageSubmissionAdminAlertEmail from "@/emails/stage-submission-admin-alert-email";
import StageSubmissionClientReceiptEmail from "@/emails/stage-submission-client-receipt-email";
import StaffWorkspaceInvitationEmail from "@/emails/staff-workspace-invitation-email";
import StaffPasswordChangedEmail from "@/emails/staff-password-changed-email";
import ProjectInvitationEmail from "@/emails/project-invitation-email";
import ClientRequestRoutedEmail from "@/emails/client-request-routed-email";
import InboxReplyEmail from "@/emails/inbox-reply-email";
import DigitalAgreementDispatchEmail from "@/emails/digital-agreement-dispatch-email";
import DigitalAgreementSignedEmail from "@/emails/digital-agreement-signed-email";
import OrderPaidEmail from "@/emails/order-paid-email";
import PaymentIncompleteEmail from "@/emails/payment-incomplete-email";
import AdminNewOrderEmail from "@/emails/admin-new-order-email";
import EmailVerificationCodeEmail from "@/emails/email-verification-code-email";
import McpConnectedEmail from "@/emails/mcp-connected-email";
import DesktopAppDownloadedEmail from "@/emails/desktop-app-downloaded-email";
import MobileAppInstalledEmail from "@/emails/mobile-app-installed-email";
import PlanUpgradedEmail from "@/emails/plan-upgraded-email";
import BetaAccessApprovedEmail from "@/emails/beta-access-approved-email";
import CliSessionAuthorizedEmail from "@/emails/cli-session-authorized-email";
import ApiKeyCreatedEmail from "@/emails/api-key-created-email";
import ApiKeyRevokedEmail from "@/emails/api-key-revoked-email";
import UsageThresholdAlertEmail from "@/emails/usage-threshold-alert-email";
import DataExportReadyEmail from "@/emails/data-export-ready-email";
import BetaRequestReceivedEmail from "@/emails/beta-request-received-email";
import SupportTicketResolvedEmail from "@/emails/support-ticket-resolved-email";
import ConnectorEnabledEmail from "@/emails/connector-enabled-email";
import CareerInterviewInvitationEmail from "@/emails/career-interview-invitation-email";
import ProductOnboardingEmail from "@/emails/product-onboarding-email";
import ProblemReportReceivedEmail from "@/emails/problem-report-received-email";
import MemoryImportCompletedEmail from "@/emails/memory-import-completed-email";
import InvoicePaymentReminderEmail from "@/emails/invoice-payment-reminder-email";
import SubscriptionCancelledEmail from "@/emails/subscription-cancelled-email";
import ConsultationRescheduledEmail from "@/emails/consultation-rescheduled-email";
import PaymentRefundProcessedEmail from "@/emails/payment-refund-processed-email";
import AccountDeletionRequestedEmail from "@/emails/account-deletion-requested-email";
import AccountDeletedConfirmationEmail from "@/emails/account-deleted-confirmation-email";
import ScheduledTaskCompletedEmail from "@/emails/scheduled-task-completed-email";
import DeepResearchReportReadyEmail from "@/emails/deep-research-report-ready-email";
import EmailChangeConfirmationEmail from "@/emails/email-change-confirmation-email";
import PublicLinkSharedEmail from "@/emails/public-link-shared-email";
import ConsultationReminderEmail from "@/emails/consultation-reminder-email";
import QuotationReminderEmail from "@/emails/quotation-reminder-email";
import QuotationApprovedEmail from "@/emails/quotation-approved-email";
import AgreementReminderEmail from "@/emails/agreement-reminder-email";
import AdminDlqCircuitAlertEmail from "@/emails/admin-dlq-circuit-alert-email";
import CareerApplicationUpdateEmail from "@/emails/career-application-update-email";
import NewDeviceSigninEmail from "@/emails/new-device-signin-email";

export interface TemplateDefinition {
  key: string;
  name: string;
  category: "commercial" | "transactional" | "lifecycle" | "onboarding" | "security" | "billing" | "operational" | "marketing" | "hr";
  description: string;
  defaultSender: string;
  replyTo: string;
  subject: string;
  getElement: () => React.ReactElement;
}

export const EMAIL_TEMPLATE_REGISTRY: Record<string, TemplateDefinition> = {
  ...Object.fromEntries(OPERATIONAL_NOTICE_PREVIEWS.map(template => [template.key, template])),
  "order-paid": {
    key: "order-paid",
    name: "Online Payment Received (Cashfree)",
    category: "billing",
    description: "Sent after Cashfree confirms a payment. Invoice and receipt PDFs attached.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Payment received — Logic Intelligence Technologies",
    getElement: () => <OrderPaidEmail />,
  },
  "payment-incomplete": {
    key: "payment-incomplete",
    name: "Payment Not Completed (Cashfree)",
    category: "billing",
    description: "Sent once when an online payment fails, is cancelled or expires, with a link to try again.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Your payment did not go through — Logic Intelligence Technologies",
    getElement: () => <PaymentIncompleteEmail />,
  },
  "admin-new-order": {
    key: "admin-new-order",
    name: "Admin: New Paid Order",
    category: "operational",
    description: "Alerts the team when a client pays online.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "New paid order",
    getElement: () => <AdminNewOrderEmail />,
  },
  "email-verification-code": {
    key: "email-verification-code",
    name: "Email Verification Code",
    category: "security",
    description: "6-digit code that confirms a new account's email address.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "482913 is your Logic Intelligence Technologies verification code",
    getElement: () => <EmailVerificationCodeEmail />,
  },
  "enterprise-checklist-invitation": {
    key: "enterprise-checklist-invitation",
    name: "Enterprise Checklist Invitation",
    category: "commercial",
    description: "Invites client stakeholders to review the 50-point engineering checklist and select scope.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Review: 50-Point Enterprise Deployment Checklist",
    getElement: () => (
      <EnterpriseChecklistInvitationEmail
        recipientName="Marcus Vance"
        company="Apex Logistics"
        inviteUrl="https://www.logicintelligencetechnologies.in/checklist/demo-token"
        expiresAt="2026-11-15T00:00:00.000Z"
      />
    ),
  },
  "enterprise-checklist-submission-receipt": {
    key: "enterprise-checklist-submission-receipt",
    name: "Enterprise Checklist Submission Receipt",
    category: "commercial",
    description: "Confirms client submission of selected engineering checkpoints with reference ID.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Checklist Selections Confirmed (LIT-CHK-2026-8812)",
    getElement: () => (
      <EnterpriseChecklistSubmissionReceiptEmail
        recipientName="Marcus Vance"
        confirmationReference="LIT-CHK-2026-8812"
        selectedCount={38}
        selectedPoints={[
          { number: 1, title: "Deterministic Latency SLA", phase: "Phase 1: Architecture" },
          { number: 2, title: "Zero-PHI Boundary Enforcement", phase: "Phase 2: Security" },
          { number: 3, title: "TorchScript Forensics Pipeline", phase: "Phase 3: ML Integration" },
        ]}
      />
    ),
  },
  "enterprise-checklist-admin-alert": {
    key: "enterprise-checklist-admin-alert",
    name: "Enterprise Checklist Admin Alert",
    category: "operational",
    description: "Alerts executive team when a client submits their enterprise checklist selections.",
    defaultSender: "system@logicintelligencetechnologies.in",
    replyTo: "marcus@apexlogistics.com",
    subject: "Checklist Submission: Apex Logistics (38 pts)",
    getElement: () => (
      <EnterpriseChecklistAdminAlertEmail
        recipientName="Marcus Vance"
        recipientEmail="marcus@apexlogistics.com"
        company="Apex Logistics"
        confirmationReference="LIT-CHK-2026-8812"
        selectedCount={38}
        adminUrl="https://www.logicintelligencetechnologies.in/admin/proposals/checklist-review?ref=LIT-CHK-2026-8812"
        clientNotes="Focus on private tenant deployment and real-time audio verification."
      />
    ),
  },
  "new-lead-notification": {
    key: "new-lead-notification",
    name: "New Lead Notification (Admin)",
    category: "operational",
    description: "Dispatched to admin mailbox when a website visitor submits an inquiry or project scope.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "daniel@omniglobal.com",
    subject: "New website enquiry: Daniel Croft",
    getElement: () => (
      <NewLeadNotificationEmail
        fullName="Daniel Croft"
        companyName="OmniGlobal Tech"
        email="daniel@omniglobal.com"
        phone="+1 (555) 019-2834"
        service="Enterprise Hospital AI Core"
        requirements="Seeking multi-facility EHR intelligence integration."
        submissionDate="2026-10-14"
      />
    ),
  },
  "lead-confirmation": {
    key: "lead-confirmation",
    name: "Lead Confirmation (Customer)",
    category: "lifecycle",
    description: "Immediate confirmation sent to prospective clients acknowledging receipt of their inquiry.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "We received your message | Logic Intelligence Technologies",
    getElement: () => (
      <LeadConfirmationEmail
        fullName="Daniel Croft"
        service="Enterprise Hospital AI Core"
      />
    ),
  },
  "consultation-registration-received": {
    key: "consultation-registration-received",
    name: "Consultation Registration Received",
    category: "transactional",
    description: "Dispatched to clients upon registering for an engineering consultation, confirming receipt while awaiting admin review and meeting scheduling.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Consultation Request Received: Technical Discovery Call — Logic Intelligence Technologies",
    getElement: () => (
      <ConsultationRegistrationReceivedEmail
        fullName="Daniel Croft"
        consultationType="Technical Discovery Call"
        bookingRef="LIT-BK-2026-9021"
        slotFormatted="Saturday, October 17, 2026 at 10:00 AM (IST)"
        timezone="Asia/Kolkata (IST · UTC+05:30)"
        duration="45 Mins"
        companyName="OmniGlobal Tech"
        notes="Discussing RAG pipeline architecture and model latency targets."
      />
    ),
  },
  "consultation-booking-confirmation": {
    key: "consultation-booking-confirmation",
    name: "Consultation Booking Confirmation",
    category: "transactional",
    description: "Dispatched to clients confirming their scheduled engineering consultation with Google Meet video link and iCalendar attachment.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Consultation Confirmed: Technical Discovery Call — Logic Intelligence Technologies",
    getElement: () => (
      <ConsultationBookingConfirmationEmail
        fullName="Daniel Croft"
        consultationType="Technical Discovery Call"
        bookingRef="LIT-BK-2026-9021"
        slotFormatted="Saturday, October 17, 2026 at 10:00 AM (IST)"
        timezone="Asia/Kolkata (IST · UTC+05:30)"
        duration="30 Mins"
        meetingUrl="https://meet.google.com/lit-arch-briefing"
        calendarAddUrl="https://calendar.google.com"
        companyName="OmniGlobal Tech"
        notes="Discussing RAG pipeline architecture and model latency targets."
      />
    ),
  },
  "welcome": {
    key: "welcome",
    name: "Welcome Onboarding",
    category: "lifecycle",
    description: "Welcomes newly registered client account holders to the corporate platform.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Welcome to Logic Intelligence Technologies",
    getElement: () => (
      <WelcomeEmail
        fullName="Sarah Chen"
        email="sarah.chen@enterprise.com"
      />
    ),
  },
  "proposal-sent": {
    key: "proposal-sent",
    name: "Commercial Proposal Sent",
    category: "commercial",
    description: "Notifies client leadership that an official commercial proposal is ready for review.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Proposal: Enterprise Speech Intelligence Architecture",
    getElement: () => (
      <ProposalSentEmail
        fullName="Marcus Vance"
        proposalUrl="https://www.logicintelligencetechnologies.in/proposals/PRP-9021"
      />
    ),
  },
  "quotation": {
    key: "quotation",
    name: "Client Quotation Presentation",
    category: "commercial",
    description: "Presents formal itemized quotation with 50/50 payment milestone terms and secure sign-off link.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Quotation: Enterprise Next.js Engineering — Logic Intelligence Technologies",
    getElement: () => (
      <QuotationEmail
        recipientName="Marcus Vance"
        companyName="Apex Health Systems"
        projectTitle="Enterprise Next.js 16 Web Architecture"
        quotationRef="LIT-QT-2026-0001"
        totalFormatted="₹50,000.00"
        validUntil="November 15, 2026"
        quotationUrl="https://www.logicintelligencetechnologies.in/quotation/sample-token"
        selectedServicesCount={1}
      />
    ),
  },
  "onboarding-invitation": {
    key: "onboarding-invitation",
    name: "Client Technical Onboarding",
    category: "lifecycle",
    description: "Invites client technical leads to initialize production onboarding, repositories, and credentials.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "LIT | Client Technical Onboarding & Systems Setup",
    getElement: () => (
      <OnboardingInvitationEmail
        recipientName="Marcus Vance"
        companyName="Apex Health Systems"
        projectTitle="Enterprise Digital Architecture"
        onboardingUrl="https://www.logicintelligencetechnologies.in/onboard?token=sample"
      />
    ),
  },
  "invoice": {
    key: "invoice",
    name: "Commercial Invoice",
    category: "billing",
    description: "Transmits official invoice details and secure payment link.",
    defaultSender: "billing@logicintelligencetechnologies.in",
    replyTo: "billing@logicintelligencetechnologies.in",
    subject: "Invoice INV-2026-104 from Logic Intelligence Technologies",
    getElement: () => (
      <InvoiceEmail
        fullName="Marcus Vance"
        invoiceNumber="INV-2026-104"
        amount="USD 25,000"
        dueDate="2026-11-15"
        invoiceUrl="https://www.logicintelligencetechnologies.in/billing/INV-2026-104"
      />
    ),
  },
  "payment-received": {
    key: "payment-received",
    name: "Payment Receipt",
    category: "billing",
    description: "Confirms receipt of client payment against an invoice.",
    defaultSender: "billing@logicintelligencetechnologies.in",
    replyTo: "billing@logicintelligencetechnologies.in",
    subject: "Payment received — thank you",
    getElement: () => (
      <PaymentReceivedEmail
        fullName="Marcus Vance"
        amount="USD 25,000"
        invoiceNumber="INV-2026-104"
      />
    ),
  },
  "payment-verified-dual-document": {
    key: "payment-verified-dual-document",
    name: "Payment Verified & Dual Documents",
    category: "billing",
    description: "Delivers the Invoice and Payment Receipt PDFs with stage unlocking instructions.",
    defaultSender: "billing@logicintelligencetechnologies.in",
    replyTo: "billing@logicintelligencetechnologies.in",
    subject: "Payment Verified & Documents Issued (Invoice + Payment Receipt)",
    getElement: () => (
      <PaymentVerifiedDualDocumentEmail
        recipientName="Marcus Vance"
        milestoneTitle="Step 4: Initial Project Milestone (50%)"
        amountPaid="₹1,50,000.00"
        paymentDate="October 14, 2026"
        utrReference="YESB2628810294"
        bankCreditReference="YESB-CMS-20261014-9918"
        invoiceDownloadUrl="https://www.logicintelligencetechnologies.in/portal"
        receiptDownloadUrl="https://www.logicintelligencetechnologies.in/portal"
        stageNumber={6}
        nextStageUrl="https://www.logicintelligencetechnologies.in/onboarding"
      />
    ),
  },
  "password-reset": {
    key: "password-reset",
    name: "Password Reset Request",
    category: "security",
    description: "Single-use secure credential recovery link for corporate account owners.",
    defaultSender: "security@logicintelligencetechnologies.in",
    replyTo: "no-reply@logicintelligencetechnologies.in",
    subject: "Reset your password",
    getElement: () => (
      <PasswordResetEmail
        fullName="Sarah Chen"
        resetLink="https://www.logicintelligencetechnologies.in/auth/reset-password?token=sample"
      />
    ),
  },
  "login-notification": {
    key: "login-notification",
    name: "Security Login Alert",
    category: "security",
    description: "Alerts user when a new browser session or IP address accesses their account.",
    defaultSender: "security@logicintelligencetechnologies.in",
    replyTo: "security@logicintelligencetechnologies.in",
    subject: "New login from macOS / Chrome 129",
    getElement: () => (
      <LoginNotificationEmail
        email="priya@example.com"
        parsedDevice="macOS / Chrome 129"
        ipAddress="103.21.14.8"
        location="Coimbatore, India"
        when="2026-10-14 18:30 IST"
      />
    ),
  },
  "project-kickoff": {
    key: "project-kickoff",
    name: "Project Kickoff",
    category: "operational",
    description: "Notifies team and client sponsors of project initiation and sprint schedules.",
    defaultSender: "delivery@logicintelligencetechnologies.in",
    replyTo: "delivery@logicintelligencetechnologies.in",
    subject: "Project kickoff: Clinic Booking Website",
    getElement: () => (
      <ProjectKickoffEmail
        fullName="Marcus Vance"
        projectName="Clinic Booking Website"
      />
    ),
  },
  "project-delivered": {
    key: "project-delivered",
    name: "Project Milestone Delivered",
    category: "operational",
    description: "Announces completion and verification of an engineering milestone.",
    defaultSender: "delivery@logicintelligencetechnologies.in",
    replyTo: "delivery@logicintelligencetechnologies.in",
    subject: "Project delivery milestone: Clinic Booking Website",
    getElement: () => (
      <ProjectDeliveredEmail
        fullName="Marcus Vance"
        projectName="Clinic Booking Website"
      />
    ),
  },
  "maintenance-renewal": {
    key: "maintenance-renewal",
    name: "Maintenance SLA Renewal",
    category: "billing",
    description: "Periodic notice for ongoing enterprise SLA support and maintenance renewal.",
    defaultSender: "billing@logicintelligencetechnologies.in",
    replyTo: "billing@logicintelligencetechnologies.in",
    subject: "Maintenance renewal notice: Enterprise SLA 24/7 Support Tier",
    getElement: () => (
      <MaintenanceRenewalEmail
        fullName="Priya Sharma"
        expiryDate="2026-12-01"
        renewLink="https://www.logicintelligencetechnologies.in/billing/renew"
      />
    ),
  },
  "newsletter-confirmation": {
    key: "newsletter-confirmation",
    name: "Newsletter Subscription Confirmed",
    category: "marketing",
    description: "Confirms newsletter opt-in with unsubscribe capability.",
    defaultSender: "newsletter@logicintelligencetechnologies.in",
    replyTo: "no-reply@logicintelligencetechnologies.in",
    subject: "Subscription confirmed",
    getElement: () => (
      <NewsletterConfirmationEmail
        email="subscriber@techhorizon.io"
        unsubscribeUrl="https://www.logicintelligencetechnologies.in/unsubscribe?token=sample"
      />
    ),
  },
  "newsletter-double-optin": {
    key: "newsletter-double-optin",
    name: "Newsletter Double Opt-In",
    category: "transactional",
    description: "Requires email verification click before adding subscriber to marketing lists.",
    defaultSender: "newsletter@logicintelligencetechnologies.in",
    replyTo: "no-reply@logicintelligencetechnologies.in",
    subject: "Confirm your newsletter subscription",
    getElement: () => (
      <NewsletterDoubleOptinEmail
        confirmUrl="https://www.logicintelligencetechnologies.in/api/newsletter/confirm?token=sample"
      />
    ),
  },
  "outreach-sequence": {
    key: "outreach-sequence",
    name: "Outreach Sequence",
    category: "commercial",
    description: "Direct relationship development email sent to verified enterprise executives.",
    defaultSender: "vikash@logicintelligencetechnologies.in",
    replyTo: "vikash@logicintelligencetechnologies.in",
    subject: "Enterprise Voice Systems Architecture",
    getElement: () => (
      <OutreachSequenceEmail
        bodyHtml="<p>Following up on our discussion regarding autonomous voice agent infrastructure for enterprise workflows.</p>"
      />
    ),
  },
  "checklist-download": {
    key: "checklist-download",
    name: "Checklist PDF Delivery",
    category: "commercial",
    description: "Delivers direct link to the 50-Point Enterprise Deployment Checklist PDF.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Your 50-Point Deployment Checklist PDF",
    getElement: () => (
      <ChecklistDownloadEmail
        fullName="Alexander Wright"
        downloadUrl="https://www.logicintelligencetechnologies.in/api/checklist/download?token=sample"
      />
    ),
  },
  "checklist-submission": {
    key: "checklist-submission",
    name: "Checklist General Submission",
    category: "operational",
    description: "Internal ledger receipt for standard checklist submissions.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "alexander@apexenterprises.com",
    subject: "Checklist review submitted by alexander@apexenterprises.com",
    getElement: () => (
      <ChecklistSubmissionEmail
        email="alexander@apexenterprises.com"
        type="Enterprise Deployment Checklist"
        answers={["Section 1: Architecture Completed", "Section 2: Security Review Passed"]}
        submissionDate="2026-10-14"
      />
    ),
  },
  "testimonial-request": {
    key: "testimonial-request",
    name: "Testimonial & Feedback Request",
    category: "marketing",
    description: "Requests project feedback and client testimonials following milestone completion.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "How was your experience with Logic Intelligence Technologies?",
    getElement: () => (
      <TestimonialRequestEmail
        fullName="Sarah Chen"
        reviewLink="https://www.logicintelligencetechnologies.in/testimonials/submit"
      />
    ),
  },
  "job-application": {
    key: "job-application",
    name: "Job Application Receipt",
    category: "hr",
    description: "Confirms receipt of candidate resume and application for open engineering positions.",
    defaultSender: "careers@logicintelligencetechnologies.in",
    replyTo: "careers@logicintelligencetechnologies.in",
    subject: "Application received — Principal Speech AI Engineer",
    getElement: () => (
      <JobApplicationEmail
        fullName="Priya Sharma"
        role="Principal Speech AI Engineer"
      />
    ),
  },
  "weekly-recognition": {
    key: "weekly-recognition",
    name: "Weekly Internal Recognition",
    category: "hr",
    description: "Internal company announcement recognizing engineering and operational achievements.",
    defaultSender: "team@logicintelligencetechnologies.in",
    replyTo: "team@logicintelligencetechnologies.in",
    subject: "Weekly recognition: Arjun Dev",
    getElement: () => (
      <WeeklyRecognitionEmail
        fullName="Arjun Dev"
        detail="Outstanding contribution to low-latency streaming speech pipeline."
      />
    ),
  },
  "broadcast": {
    key: "broadcast",
    name: "Corporate Broadcast Announcement",
    category: "marketing",
    description: "Organization-wide announcement regarding platform updates and milestones.",
    defaultSender: "announcements@logicintelligencetechnologies.in",
    replyTo: "no-reply@logicintelligencetechnologies.in",
    subject: "Q4 Technology Roadmap Update",
    getElement: () => (
      <BroadcastEmail
        fullName="Valued Client"
        subjectLine="Q4 Technology Roadmap Update"
        messageBody="We are excited to share key updates on our enterprise speech and vision systems."
      />
    ),
  },
  "admin-generic": {
    key: "admin-generic",
    name: "Administrative System Notification",
    category: "operational",
    description: "Internal infrastructure maintenance alerts and automated job notifications.",
    defaultSender: "system@logicintelligencetechnologies.in",
    replyTo: "system@logicintelligencetechnologies.in",
    subject: "Scheduled maintenance completed",
    getElement: () => (
      <AdminGenericEmail message="Scheduled maintenance window completed successfully." />
    ),
  },
  "engagement-portal-invitation": {
    key: "engagement-portal-invitation",
    name: "Engagement Portal Invitation",
    category: "lifecycle",
    description: "Invites client stakeholders to access their dedicated client lifecycle engagement portal.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Your Client Lifecycle & Project Portal: Apex Logistics",
    getElement: () => (
      <EngagementPortalInvitationEmail
        recipientName="Marcus Vance"
        companyName="Apex Logistics"
        projectTitle="Enterprise AI & Cloud Infrastructure Architecture"
        engagementRef="ENG-2026-LIT-SAMPLE"
        portalUrl="https://www.logicintelligencetechnologies.in/engagement/ENG-2026-LIT-SAMPLE"
        workspaceUrl="https://www.logicintelligencetechnologies.in/client/login?ref=ENG-2026-LIT-SAMPLE"
      />
    ),
  },
  "stage-approved-client": {
    key: "stage-approved-client",
    name: "Stage Approved Client Notification",
    category: "lifecycle",
    description: "Notifies client when a submitted engagement stage is officially verified and approved.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Step 2 Approved: Apex Logistics",
    getElement: () => (
      <StageApprovedClientEmail
        recipientName="Marcus Vance"
        companyName="Apex Logistics"
        engagementRef="ENG-2026-LIT-SAMPLE"
        approvedStageOrdinal={4}
        approvedStageTitle="SOW Execution & Verification"
        nextStageOrdinal={5}
        nextStageTitle="Commercial Invoice & Settlement"
        nextStageUrl="https://www.logicintelligencetechnologies.in/portal"
        adminNotes="All statement of work clauses and deliverables verified."
      />
    ),
  },
  "stage-submission-admin-alert": {
    key: "stage-submission-admin-alert",
    name: "Stage Submission Admin Alert",
    category: "operational",
    description: "Alerts engineering administrators when a client submits stage artifacts requiring review.",
    defaultSender: "system@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Action Required: Step 2 submitted by Apex Logistics",
    getElement: () => (
      <StageSubmissionAdminAlertEmail
        companyName="Apex Logistics"
        contactName="Marcus Vance"
        contactEmail="marcus@apexlogistics.com"
        engagementRef="ENG-2026-LIT-SAMPLE"
        stageOrdinal={4}
        stageTitle="SOW Execution & Verification"
        submittedSummary="Signed SOW agreement submitted with authorized signature"
        detailsList={[
          { label: "Document Reference", value: "SOW-2026-APEX-01" },
          { label: "Signatory", value: "Marcus Vance (VP Engineering)" },
        ]}
        adminPortalUrl="https://www.logicintelligencetechnologies.in/admin"
      />
    ),
  },
  "stage-submission-client-receipt": {
    key: "stage-submission-client-receipt",
    name: "Stage Submission Client Receipt",
    category: "lifecycle",
    description: "Acknowledges receipt of client stage submission with record verification.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Submission Confirmed · Step 2 (SOW Verification)",
    getElement: () => (
      <StageSubmissionClientReceiptEmail
        recipientName="Marcus Vance"
        companyName="Apex Logistics"
        engagementRef="ENG-2026-LIT-SAMPLE"
        stageOrdinal={4}
        stageTitle="SOW Execution & Verification"
        submittedSummary="Signed SOW agreement received by engineering operations"
        detailsList={[
          { label: "Document Reference", value: "SOW-2026-APEX-01" },
          { label: "Status", value: "Queued for Executive Verification" },
        ]}
        portalUrl="https://www.logicintelligencetechnologies.in/portal"
        nextStageTitle="Commercial Invoice & Settlement"
      />
    ),
  },
  "staff-workspace-invitation": {
    key: "staff-workspace-invitation",
    name: "Staff Workspace Provisioning Invitation",
    category: "operational",
    description: "Invites provisioned LIT staff member to their private admin workspace with secure login instructions.",
    defaultSender: "operations@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Your LIT Staff Admin Workspace Has Been Provisioned",
    getElement: () => (
      <StaffWorkspaceInvitationEmail
        recipientName="Arun Kumar"
        recipientEmail="arun.kumar@logicintelligencetechnologies.in"
        jobTitle="Senior Full-Stack Engineer"
        department="Engineering"
        systemRole="developer"
        workspaceUrl="https://www.logicintelligencetechnologies.in/login?next=/admin/workspaces/e0000000-0000-0000-0000-000000000001"
        workspaceUuid="e0000000-0000-0000-0000-000000000001"
      />
    ),
  },
  "project-invitation": {
    key: "project-invitation",
    name: "Project Collaboration Invitation",
    category: "operational",
    description: "Invites verified LIT staff member to collaborate on a client project team with cryptographic token.",
    defaultSender: "operations@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Project Collaboration Invitation: Client Engineering Engagement | LIT",
    getElement: () => (
      <ProjectInvitationEmail
        recipientName="Arun Kumar"
        recipientEmail="arun.kumar@logicintelligencetechnologies.in"
        projectTitle="Enterprise Healthcare AI Deployment"
        requestedRole="Technical Collaborator"
        invitationUrl="https://www.logicintelligencetechnologies.in/admin/invitations/sample-token/accept"
        inviterName="Vikash Saravanan"
        expiresInDays={7}
      />
    ),
  },
  "inbox-reply": {
    key: "inbox-reply",
    name: "Reply from the Channel Inbox",
    category: "operational",
    description: "The answer to somebody who wrote to the company by email.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Re: Website for a clinic",
    getElement: () => <InboxReplyEmail subject="Website for a clinic" reply={"Hello Priya,\n\nThank you for your message. For your website we need:\n\n- the pages that you want\n- your logo and your pictures\n- the date on which it should be online\n\nWith this information we send you a **written quotation**."} />,
  },
  "client-request-routed": {
    key: "client-request-routed",
    name: "Client Request Routed Notification",
    category: "operational",
    description: "Notifies assigned staff lead of incoming client message, change request, meeting, or ticket.",
    defaultSender: "notifications@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "[Client Request] New Message Assigned to You | LIT",
    getElement: () => (
      <ClientRequestRoutedEmail
        staffName="Arun Kumar"
        requestType="CLIENT MESSAGE"
        summary="Client submitted architecture requirements for authentication flow."
        clientEmail="client@enterprise.com"
        actionUrl="https://www.logicintelligencetechnologies.in/admin/command-center"
      />
    ),
  },
  "digital-agreement-dispatch-email": {
    key: "digital-agreement-dispatch-email",
    name: "Digital Agreement Signature Invitation",
    category: "commercial",
    description: "Dispatches a SHA-256 tamper-evident digital agreement for review and e-signature.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Digital Agreement Ready for Signature: Employment Agreement (LIT-AGR-2026-0001)",
    getElement: () => (
      <DigitalAgreementDispatchEmail
        recipientName="Arun Kumar"
        agreementTitle="Full-Time Engineering Employment Agreement"
        referenceCode="LIT-AGR-2026-0001"
        recipientRole="Lead Full-Stack Engineer"
        recipientOrg="Logic Intelligence Technologies"
        effectiveDate="2026-12-15"
        compensationOrFee="As per Compensation Schedule A"
        signUrl="https://www.logicintelligencetechnologies.in/agreement/sample-token"
      />
    ),
  },
  "digital-agreement-signed-email": {
    key: "digital-agreement-signed-email",
    name: "Digital Agreement Executed & Sealed Receipt",
    category: "commercial",
    description: "Confirms SHA-256 electronic signature execution to signatory and founder leadership.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Confirmation: Signed Full-Time Engineering Employment Agreement (LIT-AGR-2026-0001)",
    getElement: () => (
      <DigitalAgreementSignedEmail
        mode="signer"
        agreementTitle="Full-Time Engineering Employment Agreement"
        referenceCode="LIT-AGR-2026-0001"
        signedName="Arun Kumar"
        signedRole="Lead Full-Stack Engineer"
        signedOrg="Logic Intelligence Technologies"
        signedAtUtc="2026-12-03T07:30:00.000Z"
        sha256Hash="a1b2c3d4e5f60708090a0b0c0d0e0f102132435465768798a9bacbdcedfe0f12"
        actionUrl="https://www.logicintelligencetechnologies.in/agreement/sample-token"
      />
    ),
  },
  "staff-password-changed": {
    key: "staff-password-changed",
    name: "Staff Account Password Changed Alert",
    category: "security",
    description: "Security notification sent to staff members when their workspace password is changed.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Security alert: your LIT Staff account password was changed",
    getElement: () => (
      <StaffPasswordChangedEmail
        recipientName="Arun Kumar"
        recipientEmail="arun.kumar@logicintelligencetechnologies.in"
        employeeCode="LIT-ENG-001"
        changedAt="2026-12-03T07:30:00.000Z"
        eventReference="SEC-2026-0001"
      />
    ),
  },
  "mcp-connected": {
    key: "mcp-connected",
    name: "MCP Client Connected (Logic SI)",
    category: "security",
    description: "Confirms which app (Claude, Cursor, ChatGPT, VS Code) connected via Universal MCP OAuth 2.1.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Claude Desktop connected to Logic Super Intelligence (MCP)",
    getElement: () => <McpConnectedEmail />,
  },
  "desktop-app-downloaded": {
    key: "desktop-app-downloaded",
    name: "Desktop App Downloaded Guide",
    category: "onboarding" as TemplateDefinition["category"],
    description: "Step-by-step macOS (.dmg) and Windows (.exe/.msi) install & Gatekeeper activation guide.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Your Logic Super Intelligence Desktop App installer is ready",
    getElement: () => <DesktopAppDownloadedEmail />,
  },
  "mobile-app-installed": {
    key: "mobile-app-installed",
    name: "Mobile App Installation Guide (iOS & Android)",
    category: "transactional",
    description: "Activation instructions for iOS (.mobileconfig / IPA) and Android (.apk) installers.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Activate Logic Super Intelligence on iPhone & Android",
    getElement: () => <MobileAppInstalledEmail />,
  },
  "plan-upgraded": {
    key: "plan-upgraded",
    name: "Logic SI Plan Upgraded",
    category: "billing",
    description: "Confirms upgrade to Plus, Pro, Max, or Enterprise and newly unlocked models/tools.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Welcome to Logic Super Intelligence Pro",
    getElement: () => <PlanUpgradedEmail />,
  },
  "beta-access-approved": {
    key: "beta-access-approved",
    name: "Beta Early Access Approved",
    category: "lifecycle",
    description: "Sent when a user's Beta, TestFlight, or Connector early-access seat is approved.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Your Beta Access is approved — Logic Super Intelligence",
    getElement: () => <BetaAccessApprovedEmail />,
  },
  "cli-session-authorized": {
    key: "cli-session-authorized",
    name: "CLI Session Authorized (PKCE)",
    category: "security",
    description: "Security confirmation when `logic login` completes OAuth 2.1 browser consent.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Security alert: Logic CLI terminal session authorized",
    getElement: () => <CliSessionAuthorizedEmail />,
  },
  "api-key-created": {
    key: "api-key-created",
    name: "Developer API Key Created",
    category: "security",
    description: "Alerts developer account owners whenever a new `lsi_live_` secret key is created.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "New Logic Super Intelligence API key generated",
    getElement: () => <ApiKeyCreatedEmail />,
  },
  "api-key-revoked": {
    key: "api-key-revoked",
    name: "Developer API Key Revoked",
    category: "security",
    description: "Confirms permanent deactivation of a developer `lsi_live_` credential.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "API key revoked — Logic Super Intelligence",
    getElement: () => <ApiKeyRevokedEmail />,
  },
  "usage-threshold-alert": {
    key: "usage-threshold-alert",
    name: "Token Quota Threshold Alert",
    category: "billing",
    description: "Notifies workspace owners when token usage crosses 85% / 100% of current cycle.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Heads up: Logic SI token usage is at 85%",
    getElement: () => <UsageThresholdAlertEmail />,
  },
  "data-export-ready": {
    key: "data-export-ready",
    name: "Privacy Hub Data Export Ready",
    category: "transactional",
    description: "Confirms GDPR / Privacy Hub conversation & memory export archive is ready.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Your Privacy Hub data export is ready",
    getElement: () => <DataExportReadyEmail />,
  },
  "beta-request-received": {
    key: "beta-request-received",
    name: "Beta Request Confirmation",
    category: "lifecycle",
    description: "Immediate confirmation sent when a user submits a Beta or Connector waitlist form.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "We have received your beta request — Logic Intelligence Technologies",
    getElement: () => <BetaRequestReceivedEmail />,
  },
  "support-ticket-resolved": {
    key: "support-ticket-resolved",
    name: "Support Ticket Resolved",
    category: "operational",
    description: "Notifies clients when staff marks their Support Ticket as resolved with notes.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Support ticket resolved — Logic Intelligence Technologies",
    getElement: () => <SupportTicketResolvedEmail />,
  },
  "connector-enabled": {
    key: "connector-enabled",
    name: "Connector / Plugin Enabled",
    category: "lifecycle",
    description: "Confirms activation of GitHub, Slack, WhatsApp, or workspace Beta connectors.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Connector enabled in Logic Super Intelligence",
    getElement: () => <ConnectorEnabledEmail />,
  },
  "career-interview-invitation": {
    key: "career-interview-invitation",
    name: "Careers Interview Invitation",
    category: "hr",
    description: "Shortlisted engineering/design applicant interview invitation from LIT Coimbatore.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Interview Invitation — Logic Intelligence Technologies Careers",
    getElement: () => <CareerInterviewInvitationEmail />,
  },
  "product-onboarding": {
    key: "product-onboarding",
    name: "LIT Suite Product Onboarding",
    category: "commercial",
    description: "Environment provisioning notice for Logic Voice, Groundline, Campus Drivers, or Health Care.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Your Logic Voice environment is provisioned",
    getElement: () => <ProductOnboardingEmail />,
  },
  "problem-report-received": {
    key: "problem-report-received",
    name: "Problem Report Diagnostic Receipt",
    category: "operational",
    description: "Confirms bug/UI diagnostic submission from `/logic` Settings > Report a Problem.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Problem report logged — LIT Engineering",
    getElement: () => <ProblemReportReceivedEmail />,
  },
  "memory-import-completed": {
    key: "memory-import-completed",
    name: "Personal Intelligence Memory Imported",
    category: "lifecycle",
    description: "Confirms sanitized fact import into user-scoped Personal Intelligence memory.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Personal Intelligence memory import complete",
    getElement: () => <MemoryImportCompletedEmail />,
  },
  "invoice-payment-reminder": {
    key: "invoice-payment-reminder",
    name: "Invoice Settlement Reminder",
    category: "billing",
    description: "Friendly Cashfree settlement reminder before an invoice milestone due date.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Invoice payment reminder — Logic Intelligence Technologies",
    getElement: () => <InvoicePaymentReminderEmail />,
  },
  "subscription-cancelled": {
    key: "subscription-cancelled",
    name: "Subscription Cancellation Confirmation",
    category: "billing",
    description: "Graceful cancellation confirmation outlining end-of-cycle access and data safety.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Subscription cancelled — Logic Super Intelligence",
    getElement: () => <SubscriptionCancelledEmail />,
  },
  "consultation-rescheduled": {
    key: "consultation-rescheduled",
    name: "Engineering Consultation Rescheduled",
    category: "transactional",
    description: "Updated date/time confirmation for an existing ₹49 Engineering Consultation.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Your ₹49 Consultation slot has been updated",
    getElement: () => <ConsultationRescheduledEmail />,
  },
  "payment-refund-processed": {
    key: "payment-refund-processed",
    name: "Refund Processed Notice",
    category: "billing",
    description: "Sent when a Cashfree refund is initiated back to the customer's source instrument.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Refund processed — Logic Intelligence Technologies",
    getElement: () => <PaymentRefundProcessedEmail />,
  },
  "account-deletion-requested": {
    key: "account-deletion-requested",
    name: "Account Deletion Scheduled",
    category: "security",
    description: "Confirms irreversible deletion scheduling with a 14-day safety cancellation hold.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Account deletion scheduled — 14-day grace window active",
    getElement: () => <AccountDeletionRequestedEmail />,
  },
  "account-deleted-confirmation": {
    key: "account-deleted-confirmation",
    name: "Account Permanent Erasure Certificate",
    category: "security",
    description: "Final confirmation sent once chats, memories, and credentials are erased.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Account erasure completed — Logic Intelligence Technologies",
    getElement: () => <AccountDeletedConfirmationEmail />,
  },
  "scheduled-task-completed": {
    key: "scheduled-task-completed",
    name: "Scheduled Task Completion Notice",
    category: "lifecycle",
    description: "Sent when an autonomous scheduled Logic SI assistant run completes.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Your Logic Super Intelligence scheduled task completed",
    getElement: () => <ScheduledTaskCompletedEmail />,
  },
  "deep-research-report-ready": {
    key: "deep-research-report-ready",
    name: "Deep Research Report Ready",
    category: "lifecycle",
    description: "Sent when a multi-step Logic Apex Deep Research brief finishes synthesizing citations.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Deep Research report ready — Logic Super Intelligence",
    getElement: () => <DeepResearchReportReadyEmail />,
  },
  "email-change-confirmation": {
    key: "email-change-confirmation",
    name: "Email Address Change Confirmation",
    category: "security",
    description: "Security verification email sent during primary account email updates.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Confirm your new Logic account email address",
    getElement: () => <EmailChangeConfirmationEmail />,
  },
  "public-link-shared": {
    key: "public-link-shared",
    name: "Public Conversation Link Created",
    category: "security",
    description: "Receipt sent when a read-only shared /logic snapshot link is published.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Shared snapshot published — Logic Super Intelligence",
    getElement: () => <PublicLinkSharedEmail />,
  },
  "consultation-reminder": {
    key: "consultation-reminder",
    name: "Engineering Consultation Reminder",
    category: "transactional",
    description: "Upcoming slot reminder for a confirmed ₹49 Architecture Consultation.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Reminder: Your LIT Engineering Consultation starts soon",
    getElement: () => <ConsultationReminderEmail />,
  },
  "quotation-reminder": {
    key: "quotation-reminder",
    name: "Quotation Review Follow-Up",
    category: "commercial",
    description: "Friendly follow-up on pending project quotations before validity expiry.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Reminder: Your project quotation awaits review",
    getElement: () => <QuotationReminderEmail />,
  },
  "quotation-approved": {
    key: "quotation-approved",
    name: "Quotation Approval Confirmation",
    category: "commercial",
    description: "Confirms client quotation sign-off and triggers agreement onboarding.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Quotation approved — preparing your agreement",
    getElement: () => <QuotationApprovedEmail />,
  },
  "agreement-reminder": {
    key: "agreement-reminder",
    name: "Digital Agreement Signature Reminder",
    category: "commercial",
    description: "Reminds client contacts to complete e-signature on pending service agreements.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Signature reminder: Your LIT service agreement is ready",
    getElement: () => <AgreementReminderEmail />,
  },
  "admin-dlq-circuit-alert": {
    key: "admin-dlq-circuit-alert",
    name: "Admin Dead-Letter Circuit Alert",
    category: "operational",
    description: "Internal operations alert when outbox or webhook circuit thresholds trip.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Operational Alert: Dead-letter circuit threshold reached",
    getElement: () => <AdminDlqCircuitAlertEmail />,
  },
  "career-application-update": {
    key: "career-application-update",
    name: "Career Application Status Update",
    category: "hr",
    description: "Status update email sent as engineering applicants progress between review stages.",
    defaultSender: "hello@logicintelligencetechnologies.in",
    replyTo: "hello@logicintelligencetechnologies.in",
    subject: "Update on your application — Logic Intelligence Technologies",
    getElement: () => <CareerApplicationUpdateEmail />,
  },
  "new-device-signin": {
    key: "new-device-signin",
    name: "New Device Sign-In Security Alert",
    category: "security",
    description: "Alert sent when a fresh browser, mobile, or Desktop App session authenticates.",
    defaultSender: "no-reply@logicintelligencetechnologies.in",
    replyTo: "support@logicintelligencetechnologies.in",
    subject: "Security notice: New device sign-in on Logic SI",
    getElement: () => <NewDeviceSigninEmail />,
  },
};

export async function renderTemplatePreview(key: string) {
  const def = EMAIL_TEMPLATE_REGISTRY[key];
  if (!def) {
    throw new Error(`Unknown email template: ${key}`);
  }

  const el = def.getElement();
  const html = await render(el);
  const plainText = await render(el, { plainText: true });

  const linkMatches = html.match(/href="([^"]+)"/g) || [];
  const links = linkMatches
    .map((m) => m.replace(/^href="/, "").replace(/"$/, ""))
    .filter((href) => !href.startsWith("mailto:") && !href.startsWith("#"));

  const brandLogo: "lit" | "logic-si" = html.includes("logic-si-logo.png") ? "logic-si" : "lit";
  const htmlBytes = Buffer.byteLength(html, "utf8");

  return {
    ...def,
    html,
    plainText,
    links: Array.from(new Set(links)),
    brandLogo,
    htmlBytes,
  };
}
