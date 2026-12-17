import "server-only";
import { dispatchUserNotification } from "./dispatch";

/**
 * 14-Event Flagship Notifications Orchestrator for Logic Super Intelligence.
 * Unifies In-App Notification Inbox, Supabase Realtime Desktop/Web bridge,
 * RFC 8291 VAPID Web Push, and Quiet Hours / Privacy Shielding.
 */

export async function notifyAiResponseReady(args: {
  userId: string;
  conversationId: string;
  modelLabel: string;
  previewText: string;
}) {
  return dispatchUserNotification({
    userId: args.userId,
    category: "ai_completion",
    title: `${args.modelLabel} finished replying`,
    body: args.previewText.slice(0, 200) || "Your Logic Super Intelligence response is ready.",
    href: `/logic/chat/${args.conversationId}`,
  });
}

export async function notifyDeepResearchReady(args: {
  userId: string;
  conversationId: string;
  topic: string;
}) {
  return dispatchUserNotification({
    userId: args.userId,
    category: "ai_completion",
    title: "Deep Research report ready",
    body: `Verified research brief for "${args.topic.slice(0, 80)}" is ready in your chat.`,
    href: `/logic/chat/${args.conversationId}`,
  });
}

export async function notifyScheduledTaskDone(args: {
  userId: string;
  taskName: string;
  conversationId?: string | null;
}) {
  return dispatchUserNotification({
    userId: args.userId,
    category: "scheduled_tasks",
    title: `Scheduled task finished: ${args.taskName.slice(0, 60)}`,
    body: "Open Logic Super Intelligence to review the completed run.",
    href: args.conversationId ? `/logic/chat/${args.conversationId}` : "/logic/new",
  });
}

export async function notifyQuota80Warning(args: {
  userId: string;
  email?: string | null;
  usedPct: number;
}) {
  return dispatchUserNotification({
    userId: args.userId,
    email: args.email,
    category: "billing_quota",
    title: `${args.usedPct}% of your usage limit reached`,
    body: "Upgrade inside Logic SI for 10×–50× token capacity without interruption.",
    href: "/logic/new?upgrade=1",
  });
}

export async function notifyQuota100Reached(args: {
  userId: string;
  email?: string | null;
  resetsAt?: string | null;
}) {
  return dispatchUserNotification({
    userId: args.userId,
    email: args.email,
    category: "billing_quota",
    title: "Usage limit reached",
    body: args.resetsAt
      ? `Your window resets at ${new Date(args.resetsAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Kolkata" })} IST. Upgrade any time to continue immediately.`
      : "Upgrade your plan in-app to continue immediately.",
    href: "/logic/new?upgrade=1",
  });
}

export async function notifyQuotaResetAvailable(args: {
  userId: string;
  email?: string | null;
}) {
  return dispatchUserNotification({
    userId: args.userId,
    email: args.email,
    category: "billing_quota",
    title: "Your Logic Super Intelligence quota has reset",
    body: "Fresh token capacity is now available across Logic Opus 0.1 and Cadence 0.1.",
    href: "/logic/new",
  });
}

export async function notifyPlanActivated(args: {
  userId: string;
  email?: string | null;
  planName: string;
}) {
  return dispatchUserNotification({
    userId: args.userId,
    email: args.email,
    category: "billing_quota",
    title: `${args.planName} plan activated`,
    body: "Expanded token limits and unlocked capabilities are active immediately.",
    href: "/logic/new",
  });
}

export async function notifyInvoicePaymentReceipt(args: {
  userId: string;
  email?: string | null;
  invoiceRef: string;
  amountLabel: string;
}) {
  return dispatchUserNotification({
    userId: args.userId,
    email: args.email,
    category: "billing_quota",
    title: `Payment received · ${args.amountLabel}`,
    body: `Reference ${args.invoiceRef} has been settled cleanly via Cashfree.`,
    href: "/settings#billing",
  });
}

export async function notifySupportReply(args: {
  userId: string;
  email?: string | null;
  ticketRef: string;
  snippet: string;
}) {
  return dispatchUserNotification({
    userId: args.userId,
    email: args.email,
    category: "support_updates",
    title: `Support update · ${args.ticketRef}`,
    body: args.snippet.slice(0, 220),
    href: "/settings#support",
  });
}

export async function notifyNewDeviceSignIn(args: {
  userId: string;
  email?: string | null;
  deviceSummary: string;
}) {
  return dispatchUserNotification({
    userId: args.userId,
    email: args.email,
    category: "security_alerts",
    title: "New device signed in to your Logic account",
    body: `${args.deviceSummary}. Review Login History in Settings if this wasn't you.`,
    href: "/settings#login-history",
  });
}

export async function notifyApiKeyCreated(args: {
  userId: string;
  email?: string | null;
  keyName: string;
}) {
  return dispatchUserNotification({
    userId: args.userId,
    email: args.email,
    category: "security_alerts",
    title: `Developer API key created: ${args.keyName}`,
    body: "A new Logic Platform API key was issued under your workspace.",
    href: "/settings#apis",
  });
}

export async function notifyMcpClientConnected(args: {
  userId: string;
  email?: string | null;
  clientName: string;
}) {
  return dispatchUserNotification({
    userId: args.userId,
    email: args.email,
    category: "security_alerts",
    title: `${args.clientName} connected via MCP`,
    body: "OAuth 2.1 PKCE bridge authorized for Logic Super Intelligence tools.",
    href: "/settings#public-keys",
  });
}

export async function notifyCliLoginApproved(args: {
  userId: string;
  deviceLabel: string;
}) {
  return dispatchUserNotification({
    userId: args.userId,
    category: "security_alerts",
    title: "Logic CLI login approved",
    body: `Terminal session (${args.deviceLabel}) has been linked to your account.`,
    href: "/settings#login-history",
  });
}

export async function notifyAccountLifecycle(args: {
  userId: string;
  email?: string | null;
  title: string;
  body: string;
}) {
  return dispatchUserNotification({
    userId: args.userId,
    email: args.email,
    category: "security_alerts",
    title: args.title,
    body: args.body,
    href: "/settings#privacy",
  });
}
