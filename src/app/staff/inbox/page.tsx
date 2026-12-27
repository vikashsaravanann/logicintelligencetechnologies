import type { Metadata } from "next";
import { requireStaffCapability } from "@/lib/auth/staff-portal";
import { InboxView } from "@/app/admin/inbox/InboxView";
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
    <div className="flex w-full flex-col gap-4 lg:h-[calc(100dvh-6.5rem)]">
      <div className="shrink-0">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Channel Inbox</h1>
        <p className="mt-1 text-sm text-slate-600">
          Telegram, WhatsApp and Instagram chats. The AI replies by itself. Take over any chat to answer yourself.
        </p>
      </div>
      <InboxView basePath="/staff/inbox" selectedKey={chat} replyAction={staffReplyInChannel} pauseAction={staffSetAiPaused} viewerId={ctx.userId} />
    </div>
  );
}
