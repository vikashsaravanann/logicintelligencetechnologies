import type { Metadata } from "next";
import { getSignedInUser } from "@/lib/logic/server";
import { MobileWelcomeGate } from "@/features/logic-ai/mobile/MobileWelcomeGate";

export const metadata: Metadata = { title: "New chat" };

export default async function NewChatPage() {
  const user = await getSignedInUser();
  return <MobileWelcomeGate initiallyAuthenticated={Boolean(user)} />;
}
