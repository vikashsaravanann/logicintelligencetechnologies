import "server-only";
import * as React from "react";
import { COMPANY } from "@/config/company";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { sendEmail } from "./send-email";
import { isValidEmail, normalizeEmail, sanitizePersonName } from "./validation";
import McpConnectedEmail from "@/emails/mcp-connected-email";
import CliSessionAuthorizedEmail from "@/emails/cli-session-authorized-email";
import DesktopAppDownloadedEmail from "@/emails/desktop-app-downloaded-email";
import MobileAppInstalledEmail from "@/emails/mobile-app-installed-email";
import BetaRequestReceivedEmail from "@/emails/beta-request-received-email";
import BetaAccessApprovedEmail from "@/emails/beta-access-approved-email";
import ProblemReportReceivedEmail from "@/emails/problem-report-received-email";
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

async function resolveUserRecipient(userId: string): Promise<{ email: string; name?: string } | null> {
  try {
    const { data } = await supabaseAdmin.auth.admin.getUserById(userId);
    const email = normalizeEmail(data?.user?.email || "");
    if (!isValidEmail(email)) return null;
    const rawName = (data?.user?.user_metadata?.full_name as string | undefined) ?? undefined;
    return { email, name: sanitizePersonName(rawName || "") || undefined };
  } catch {
    return null;
  }
}

export async function notifyOAuthClientConnected(params: {
  userId: string;
  clientId: string;
  clientName: string;
  scopes: string[];
}): Promise<void> {
  const user = await resolveUserRecipient(params.userId);
  if (!user) return;

  const isCli = /\bcli\b/i.test(params.clientName);
  const dayKey = new Date().toISOString().slice(0, 10);
  const timestamp = new Date().toUTCString();

  if (isCli) {
    await sendEmail({
      to: user.email,
      from: "noReply",
      subject: "Security alert: Logic CLI terminal session authorized",
      category: "security",
      eventType: "cli_session_authorized",
      templateKey: "cli-session-authorized",
      idempotencyKey: `cli-auth:${params.userId}:${params.clientId}:${dayKey}`,
      react: React.createElement(CliSessionAuthorizedEmail, {
        recipientName: user.name,
        cliVersion: params.clientName || "@logic-intelligence/cli",
        authorizedAt: timestamp,
      }),
    });
    return;
  }

  await sendEmail({
    to: user.email,
    from: "noReply",
    subject: `${params.clientName} connected to Logic Super Intelligence (MCP)`,
    category: "security",
    eventType: "mcp_connected",
    templateKey: "mcp-connected",
    idempotencyKey: `mcp-connect:${params.userId}:${params.clientId}:${dayKey}`,
    react: React.createElement(McpConnectedEmail, {
      recipientName: user.name,
      appName: params.clientName,
      clientId: params.clientId,
      endpointUrl: `${COMPANY.websiteUrl}/api/mcp`,
      scopes: params.scopes.length ? params.scopes : ["mcp:read", "mcp:ask"],
      connectedAt: timestamp,
    }),
  });
}

export async function notifyDesktopDownloadByUser(params: {
  userId: string;
  email?: string | null;
  fullName?: string | null;
  platform: "macOS (Universal .dmg)" | "Windows (Setup .exe)" | "Windows (.msi)";
  fileName: string;
}): Promise<void> {
  const email = normalizeEmail(params.email || "");
  if (!isValidEmail(email)) return;
  const dayKey = new Date().toISOString().slice(0, 10);
  await sendEmail({
    to: email,
    from: "noReply",
    subject: `Your Logic Super Intelligence ${params.platform} installer is ready`,
    category: "transactional",
    eventType: "desktop_app_downloaded",
    templateKey: "desktop-app-downloaded",
    idempotencyKey: `desktop-dl:${params.userId}:${params.fileName}:${dayKey}`,
    react: React.createElement(DesktopAppDownloadedEmail, {
      recipientName: sanitizePersonName(params.fullName || "") || undefined,
      platform: params.platform,
      fileName: params.fileName,
    }),
  });
}

export async function notifyMobileDownloadByUser(params: {
  userId: string;
  email?: string | null;
  fullName?: string | null;
  devicePlatform: "iOS (.mobileconfig Profile)" | "Android (.apk)" | "Mobile Browser PWA";
}): Promise<void> {
  const email = normalizeEmail(params.email || "");
  if (!isValidEmail(email)) return;
  const dayKey = new Date().toISOString().slice(0, 10);
  await sendEmail({
    to: email,
    from: "noReply",
    subject: `Activate Logic Super Intelligence on ${params.devicePlatform}`,
    category: "transactional",
    eventType: "mobile_app_installed",
    templateKey: "mobile-app-installed",
    idempotencyKey: `mobile-dl:${params.userId}:${params.devicePlatform}:${dayKey}`,
    react: React.createElement(MobileAppInstalledEmail, {
      recipientName: sanitizePersonName(params.fullName || "") || undefined,
      devicePlatform: params.devicePlatform,
    }),
  });
}

export async function notifyBetaRequestReceived(params: {
  email: string;
  name?: string | null;
  featureSlug: string;
  featureName: string;
  platform?: string | null;
  sourcePage?: string | null;
}): Promise<void> {
  const clean = normalizeEmail(params.email);
  if (!isValidEmail(clean)) return;
  await sendEmail({
    to: clean,
    from: "hello",
    subject: `Beta request confirmed: ${params.featureName}`,
    category: "transactional",
    eventType: "beta_request_received",
    templateKey: "beta-request-received",
    idempotencyKey: `beta-req:${clean}:${params.featureSlug}`,
    react: React.createElement(BetaRequestReceivedEmail, {
      recipientName: sanitizePersonName(params.name || "") || undefined,
      featureName: params.featureName,
      platform: params.platform || "Multi-device",
      sourcePage: params.sourcePage || "/downloads",
    }),
  });
}

export async function notifyBetaAccessApproved(params: {
  email: string;
  name?: string | null;
  featureName: string;
  requestId: string;
}): Promise<void> {
  const clean = normalizeEmail(params.email);
  if (!isValidEmail(clean)) return;
  await sendEmail({
    to: clean,
    from: "hello",
    subject: `Your Beta Access is approved: ${params.featureName}`,
    category: "transactional",
    eventType: "beta_access_approved",
    templateKey: "beta-access-approved",
    idempotencyKey: `beta-approved:${params.requestId}`,
    react: React.createElement(BetaAccessApprovedEmail, {
      recipientName: sanitizePersonName(params.name || "") || undefined,
      featureName: params.featureName,
      referenceId: `BETA-${params.requestId.slice(0, 8).toUpperCase()}`,
    }),
  });
}

export async function notifyProblemReportLogged(params: {
  email: string;
  name?: string | null;
  reportRef: string;
  category: string;
  summary: string;
  hasScreenshot: boolean;
}): Promise<void> {
  const clean = normalizeEmail(params.email);
  if (!isValidEmail(clean)) return;
  await sendEmail({
    to: clean,
    from: "noReply",
    subject: `Problem report ${params.reportRef} logged — LIT Engineering`,
    category: "transactional",
    eventType: "problem_report_received",
    templateKey: "problem-report-received",
    idempotencyKey: `bug-report:${params.reportRef}`,
    react: React.createElement(ProblemReportReceivedEmail, {
      recipientName: sanitizePersonName(params.name || "") || undefined,
      reportRef: params.reportRef,
      category: params.category,
      summary: params.summary,
      hasScreenshot: params.hasScreenshot,
    }),
  });
}

export async function sendPaymentRefundProcessedEmail(params: {
  email: string;
  name?: string | null;
  orderRef: string;
  refundAmount: string;
  refundReason?: string;
}) {
  const clean = normalizeEmail(params.email);
  if (!isValidEmail(clean)) return;
  await sendEmail({
    to: clean,
    from: "hello",
    subject: `Refund processed for ${params.orderRef} — Logic Intelligence Technologies`,
    category: "transactional",
    eventType: "payment_refund_processed",
    templateKey: "payment-refund-processed",
    idempotencyKey: `refund:${params.orderRef}`,
    react: React.createElement(PaymentRefundProcessedEmail, {
      recipientName: sanitizePersonName(params.name || "") || undefined,
      orderRef: params.orderRef,
      refundAmount: params.refundAmount,
      refundReason: params.refundReason,
    }),
  });
}

export async function sendAccountDeletionRequestedEmail(params: {
  email: string;
  name?: string | null;
  graceUntil: string;
  requestId: string;
}) {
  const clean = normalizeEmail(params.email);
  if (!isValidEmail(clean)) return;
  await sendEmail({
    to: clean,
    from: "noReply",
    subject: "Account deletion scheduled — 14-day safety window active",
    category: "security",
    eventType: "account_deletion_requested",
    templateKey: "account-deletion-requested",
    idempotencyKey: `del-req:${params.requestId}`,
    react: React.createElement(AccountDeletionRequestedEmail, {
      recipientName: sanitizePersonName(params.name || "") || undefined,
      graceUntil: params.graceUntil,
      requestId: params.requestId,
    }),
  });
}

export async function sendAccountDeletedConfirmationEmail(params: {
  email: string;
  name?: string | null;
  certificateRef: string;
}) {
  const clean = normalizeEmail(params.email);
  if (!isValidEmail(clean)) return;
  await sendEmail({
    to: clean,
    from: "noReply",
    subject: "Account erasure completed — Logic Intelligence Technologies",
    category: "security",
    eventType: "account_deleted_confirmation",
    templateKey: "account-deleted-confirmation",
    idempotencyKey: `del-done:${params.certificateRef}`,
    react: React.createElement(AccountDeletedConfirmationEmail, {
      recipientName: sanitizePersonName(params.name || "") || undefined,
      certificateRef: params.certificateRef,
    }),
  });
}

export async function sendScheduledTaskCompletedEmail(params: {
  email: string;
  name?: string | null;
  taskTitle: string;
  summaryLine: string;
  conversationUrl?: string;
  runKey: string;
}) {
  const clean = normalizeEmail(params.email);
  if (!isValidEmail(clean)) return;
  await sendEmail({
    to: clean,
    from: "noReply",
    subject: `Scheduled task finished: ${params.taskTitle}`,
    category: "transactional",
    eventType: "scheduled_task_completed",
    templateKey: "scheduled-task-completed",
    idempotencyKey: `task-done:${params.runKey}`,
    react: React.createElement(ScheduledTaskCompletedEmail, {
      recipientName: sanitizePersonName(params.name || "") || undefined,
      taskTitle: params.taskTitle,
      summaryLine: params.summaryLine,
      conversationUrl: params.conversationUrl,
    }),
  });
}

export async function sendDeepResearchReportReadyEmail(params: {
  email: string;
  name?: string | null;
  topic: string;
  sourceCount: number;
  reportUrl: string;
  runKey: string;
}) {
  const clean = normalizeEmail(params.email);
  if (!isValidEmail(clean)) return;
  await sendEmail({
    to: clean,
    from: "noReply",
    subject: `Deep Research report ready: ${params.topic.slice(0, 60)}`,
    category: "transactional",
    eventType: "deep_research_report_ready",
    templateKey: "deep-research-report-ready",
    idempotencyKey: `deep-ready:${params.runKey}`,
    react: React.createElement(DeepResearchReportReadyEmail, {
      recipientName: sanitizePersonName(params.name || "") || undefined,
      topic: params.topic,
      sourceCount: params.sourceCount,
      reportUrl: params.reportUrl,
    }),
  });
}

export async function sendEmailChangeConfirmationEmail(params: {
  email: string;
  name?: string | null;
  newEmail: string;
  confirmUrl: string;
  requestKey: string;
}) {
  const clean = normalizeEmail(params.email);
  if (!isValidEmail(clean)) return;
  await sendEmail({
    to: clean,
    from: "noReply",
    subject: "Confirm your new Logic account email address",
    category: "security",
    eventType: "email_change_confirmation",
    templateKey: "email-change-confirmation",
    idempotencyKey: `email-chg:${params.requestKey}`,
    react: React.createElement(EmailChangeConfirmationEmail, {
      recipientName: sanitizePersonName(params.name || "") || undefined,
      newEmail: params.newEmail,
      confirmUrl: params.confirmUrl,
    }),
  });
}

export async function sendPublicLinkSharedEmail(params: {
  email: string;
  name?: string | null;
  chatTitle: string;
  shareUrl: string;
  shareId: string;
}) {
  const clean = normalizeEmail(params.email);
  if (!isValidEmail(clean)) return;
  await sendEmail({
    to: clean,
    from: "noReply",
    subject: `Public snapshot link published: ${params.chatTitle}`,
    category: "security",
    eventType: "public_link_shared",
    templateKey: "public-link-shared",
    idempotencyKey: `pub-share:${params.shareId}`,
    react: React.createElement(PublicLinkSharedEmail, {
      recipientName: sanitizePersonName(params.name || "") || undefined,
      chatTitle: params.chatTitle,
      shareUrl: params.shareUrl,
    }),
  });
}

export async function sendConsultationReminderEmail(params: {
  email: string;
  name?: string | null;
  slotLabel: string;
  bookingId: string;
  reminderWindow: "24h" | "1h";
}) {
  const clean = normalizeEmail(params.email);
  if (!isValidEmail(clean)) return;
  await sendEmail({
    to: clean,
    from: "hello",
    subject: `Reminder (${params.reminderWindow === "24h" ? "24 hours" : "1 hour"}): Your Logic Intelligence Technologies consultation is coming up`,
    category: "transactional",
    eventType: "consultation_reminder",
    templateKey: "consultation-reminder",
    idempotencyKey: `consult-rem:${params.bookingId}:${params.reminderWindow}`,
    react: React.createElement(ConsultationReminderEmail, {
      recipientName: sanitizePersonName(params.name || "") || undefined,
      slotLabel: params.slotLabel,
    }),
  });
}

export async function sendQuotationReminderEmail(params: {
  email: string;
  name?: string | null;
  quotationRef: string;
  projectTitle: string;
  validUntil: string;
}) {
  const clean = normalizeEmail(params.email);
  if (!isValidEmail(clean)) return;
  await sendEmail({
    to: clean,
    from: "hello",
    subject: `Reminder: Quotation ${params.quotationRef} awaits your review`,
    category: "transactional",
    eventType: "quotation_reminder",
    templateKey: "quotation-reminder",
    idempotencyKey: `qt-rem:${params.quotationRef}`,
    react: React.createElement(QuotationReminderEmail, {
      recipientName: sanitizePersonName(params.name || "") || undefined,
      quotationRef: params.quotationRef,
      projectTitle: params.projectTitle,
      validUntil: params.validUntil,
    }),
  });
}

export async function sendQuotationApprovedEmail(params: {
  email: string;
  name?: string | null;
  quotationRef: string;
  projectTitle: string;
}) {
  const clean = normalizeEmail(params.email);
  if (!isValidEmail(clean)) return;
  await sendEmail({
    to: clean,
    from: "hello",
    subject: `Quotation ${params.quotationRef} approved — preparing agreement`,
    category: "transactional",
    eventType: "quotation_approved",
    templateKey: "quotation-approved",
    idempotencyKey: `qt-appr:${params.quotationRef}`,
    react: React.createElement(QuotationApprovedEmail, {
      recipientName: sanitizePersonName(params.name || "") || undefined,
      quotationRef: params.quotationRef,
      projectTitle: params.projectTitle,
    }),
  });
}

export async function sendAgreementReminderEmail(params: {
  email: string;
  name?: string | null;
  agreementTitle: string;
  signUrl: string;
  agreementId: string;
}) {
  const clean = normalizeEmail(params.email);
  if (!isValidEmail(clean)) return;
  await sendEmail({
    to: clean,
    from: "hello",
    subject: "Signature reminder: Your LIT service agreement is ready",
    category: "transactional",
    eventType: "agreement_reminder",
    templateKey: "agreement-reminder",
    idempotencyKey: `agr-rem:${params.agreementId}`,
    react: React.createElement(AgreementReminderEmail, {
      recipientName: sanitizePersonName(params.name || "") || undefined,
      agreementTitle: params.agreementTitle,
      signUrl: params.signUrl,
    }),
  });
}

export async function sendAdminDlqCircuitAlertEmail(params: {
  adminEmail: string;
  subsystem: string;
  failureCount: number;
  summaryText: string;
  alertKey: string;
}) {
  const clean = normalizeEmail(params.adminEmail);
  if (!isValidEmail(clean)) return;
  await sendEmail({
    to: clean,
    from: "noReply",
    subject: `Operational Alert: ${params.subsystem} (${params.failureCount} failures)`,
    category: "operational",
    eventType: "admin_dlq_circuit_alert",
    templateKey: "admin-dlq-circuit-alert",
    idempotencyKey: `dlq-alert:${params.alertKey}`,
    react: React.createElement(AdminDlqCircuitAlertEmail, {
      subsystem: params.subsystem,
      failureCount: params.failureCount,
      summaryText: params.summaryText,
    }),
  });
}

export async function sendCareerApplicationUpdateEmail(params: {
  email: string;
  name?: string | null;
  roleTitle: string;
  stageLabel: string;
  note: string;
  applicationKey: string;
}): Promise<boolean> {
  const clean = normalizeEmail(params.email);
  if (!isValidEmail(clean)) return false;
  const { success, skipped } = await sendEmail({
    to: clean,
    from: "hello",
    subject: `Your application for ${params.roleTitle}: ${params.stageLabel}`,
    category: "transactional",
    eventType: "career_application_update",
    templateKey: "career-application-update",
    idempotencyKey: `career-upd:${params.applicationKey}`,
    react: React.createElement(CareerApplicationUpdateEmail, {
      recipientName: sanitizePersonName(params.name || "") || undefined,
      roleTitle: params.roleTitle,
      stageLabel: params.stageLabel,
      note: params.note,
    }),
  });
  return success && !skipped;
}

export async function sendNewDeviceSigninEmail(params: {
  email: string;
  name?: string | null;
  deviceLabel: string;
  locationLabel: string;
  sessionKey: string;
}) {
  const clean = normalizeEmail(params.email);
  if (!isValidEmail(clean)) return;
  await sendEmail({
    to: clean,
    from: "noReply",
    subject: `Security notice: New device sign-in (${params.deviceLabel})`,
    category: "security",
    eventType: "new_device_signin",
    templateKey: "new-device-signin",
    idempotencyKey: `signin:${params.sessionKey}`,
    react: React.createElement(NewDeviceSigninEmail, {
      recipientName: sanitizePersonName(params.name || "") || undefined,
      deviceLabel: params.deviceLabel,
      locationLabel: params.locationLabel,
    }),
  });
}
