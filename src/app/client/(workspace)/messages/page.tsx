import type { Metadata } from "next";
import Link from "next/link";
import { AdminPageHeader, adminButton } from "@/components/portal/ui";
import { getPortalContext } from "@/lib/client-portal/data";
import { listClientMessages } from "@/lib/client-portal/messages";
import ClientMessagesView from "./client-messages-view";

export const metadata: Metadata = { title: "Messages | Logic Intelligence Technologies", description: "Write to us and read our answers.", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function ClientMessagesPage() {
  const portal = await getPortalContext("/client/messages");
  const thread = await listClientMessages(portal.user.email || "");
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <AdminPageHeader title="Messages" description="Write to us and read our answers here. We answer within one working day." actions={<Link href="/book-consultation" className={adminButton("secondary")}>Book a call</Link>} />
      <ClientMessagesView userEmail={portal.user.email || "Client"} threadId={thread.threadId} initialMessages={thread.messages} />
    </div>
  );
}
