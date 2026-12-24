import type { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { AdminBackLink } from "../components/AdminBackLink";
import { AdminPageHeader } from "../components/ui";
import { AiLiveBoard } from "./AiLiveBoard";
import { loadAiLive } from "./load";

export const metadata: Metadata = {
  title: "Live AI Activity | Admin | Logic Intelligence Technologies",
  description: "Which Logic Super Intelligence models are working right now, where requests come from and how fast they answer.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function AiLivePage() {
  await requireCapabilityPage("status.read", "/admin/ai-live");
  const initial = await loadAiLive();
  return (
    <div className="space-y-6">
      <AdminBackLink />
      <AdminPageHeader
        title="Live AI Activity"
        description="Every request to Logic Super Intelligence: where it came from, which model answered, which engine ran it, and how it went. Updates every 15 seconds while you use the page."
      />
      <AiLiveBoard initial={initial} />
    </div>
  );
}
