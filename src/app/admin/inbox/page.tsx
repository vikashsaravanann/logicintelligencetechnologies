import type { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { ChannelInboxView } from "@/components/portal/ChannelInboxView";
import { AdminBackLink } from "../components/AdminBackLink";
import { AdminPageHeader } from "../components/ui";
import { assignChat, replyInChannel, setAiPaused } from "./actions";
import { getInstagramReview } from "@/lib/omnichannel/instagram-review";
import { channelSetupStatus } from "@/lib/omnichannel/setup-status";

export const metadata: Metadata = {
  title: "Channel Inbox | Admin | Logic Intelligence Technologies",
  description: "Telegram, WhatsApp and Instagram conversations answered by Logic Super Intelligence.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<{ chat?: string }>;
}

/**
 * One inbox for the live messaging channels. Logic Super Intelligence answers
 * automatically; the team can read every chat, reply, and pause the AI for a
 * chat to take over by hand.
 */
export default async function AdminInboxPage({ searchParams }: Props) {
  const session = await requireCapabilityPage("support.read", "/admin/inbox");
  const [{ chat }, review] = await Promise.all([searchParams, getInstagramReview()]);
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/command-center" label="Dashboard" />}
        title="Channel Inbox"
        description="Telegram, WhatsApp and Instagram chats. Logic Super Intelligence replies automatically; pause it on any chat to reply yourself."
      />
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Channel status">
        {channelSetupStatus(process.env).map((c) => (
          <li key={c.channel} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${c.ready && (c.channel !== "instagram" || review.state === "approved") ? "bg-emerald-500 shadow-[0_0_0_4px_rgba(16,185,129,0.15)]" : "bg-amber-500 shadow-[0_0_0_4px_rgba(245,158,11,0.15)]"}`} aria-hidden />
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-slate-900">{c.label}</span>
              <span className="block text-xs text-slate-500">{!c.ready ? `Needs ${c.missing.join(", ")}` : c.channel === "instagram" ? review.text : c.channel === "founder" ? "Connected · your commands and alerts" : "Connected · AI replying"}</span>
            </span>
          </li>
        ))}
      </ul>
      <ChannelInboxView basePath="/admin/inbox" selectedKey={chat} replyAction={replyInChannel} pauseAction={setAiPaused} assignAction={assignChat} viewerId={session.userId} />
    </div>
  );
}
