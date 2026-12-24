import type { Metadata } from "next";
import { requireStaffCapability } from "@/lib/auth/staff-portal";
import { ChannelInboxView } from "@/components/portal/ChannelInboxView";
import { staffReplyInChannel, staffSetAiPaused } from "./actions";

export const metadata: Metadata = {
  title: "Channel Inbox | Staff Workspace | Logic Intelligence Technologies",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function StaffInboxPage({ searchParams }: { searchParams: Promise<{ chat?: string }> }) {
  const ctx = await requireStaffCapability("support.reply", "/staff/inbox");
  const { chat } = await searchParams;
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Channel Inbox</h1>
        <p className="mt-1 text-sm text-slate-600">
          Telegram and WhatsApp chats. Logic Super Intelligence replies automatically; take over any chat to answer yourself.
        </p>
      </div>
      <ChannelInboxView basePath="/staff/inbox" selectedKey={chat} replyAction={staffReplyInChannel} pauseAction={staffSetAiPaused} viewerId={ctx.userId} />
    </div>
  );
}
