import type { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { ChannelInboxView } from "@/components/portal/ChannelInboxView";
import { AdminBackLink } from "../components/AdminBackLink";
import { AdminPageHeader } from "../components/ui";
import { replyInChannel, setAiPaused } from "./actions";

export const metadata: Metadata = {
  title: "Channel Inbox | Admin | Logic Intelligence Technologies",
  description: "Telegram and WhatsApp conversations answered by Logic Super Intelligence.",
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
  await requireCapabilityPage("support.read", "/admin/inbox");
  const { chat } = await searchParams;
  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <AdminPageHeader
        back={<AdminBackLink href="/admin/command-center" label="Dashboard" />}
        title="Channel Inbox"
        description="Telegram and WhatsApp chats. Logic Super Intelligence replies automatically; pause it on any chat to reply yourself."
      />
      <ChannelInboxView basePath="/admin/inbox" selectedKey={chat} replyAction={replyInChannel} pauseAction={setAiPaused} />
    </div>
  );
}
