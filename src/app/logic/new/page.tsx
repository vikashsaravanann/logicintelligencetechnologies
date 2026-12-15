import type { Metadata } from "next";
import LogicApp from "@/features/logic-ai/LogicApp";

export const metadata: Metadata = { title: "New chat" };

export default function NewChatPage() {
  return <LogicApp />;
}
