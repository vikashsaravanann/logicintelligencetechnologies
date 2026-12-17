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
