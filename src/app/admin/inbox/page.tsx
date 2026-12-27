import type { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { AdminBackLink } from "../components/AdminBackLink";
import { AdminPageHeader } from "../components/ui";
import { assignChat, replyInChannel, setAiPaused } from "./actions";
import { ChannelCards } from "./InboxPanes";
import { InboxView } from "./InboxView";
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
    // On a laptop the page is exactly one screen high (shell header 3.5rem, padding 3rem).
    <div className="mx-auto flex w-full max-w-[1360px] flex-col gap-4 lg:h-[calc(100dvh-6.5rem)]">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/command-center" label="Dashboard" />}
        title="Channel Inbox"
        description="Telegram, WhatsApp and Instagram chats. The AI replies by itself. Take over any chat to reply yourself."
      />
      <ChannelCards
        channels={channelSetupStatus(process.env).map((c) => ({
          id: c.channel,
          label: c.label,
          ok: c.ready && (c.channel !== "instagram" || review.state === "approved"),
          text: !c.ready ? `Needs ${c.missing.join(", ")}` : c.channel === "instagram" ? review.text : c.channel === "founder" ? "Connected · your commands and alerts" : "Connected · AI replying",
        }))}
      />
      <InboxView basePath="/admin/inbox" selectedKey={chat} replyAction={replyInChannel} pauseAction={setAiPaused} assignAction={assignChat} viewerId={session.userId} />
    </div>
  );
}
