import type { Metadata } from "next";
import { db, getSignedInUser } from "@/lib/logic/server";
import { MobileWelcomeGate } from "@/features/logic-ai/mobile/MobileWelcomeGate";

export const metadata: Metadata = { title: "New chat" };

export default async function NewChatPage() {
  const user = await getSignedInUser();
  let initialAppOnboarded = false;
  if (user) {
    const { data: settingsRow } = await db
      .from("user_settings")
      .select("prefs")
      .eq("user_id", user.id)
      .maybeSingle();
    const prefs = (settingsRow?.prefs ?? {}) as { appOnboardedAt?: string | null };
    initialAppOnboarded = Boolean(prefs.appOnboardedAt);
  }
  return <MobileWelcomeGate initiallyAuthenticated={Boolean(user)} initialAppOnboarded={initialAppOnboarded} />;
}
