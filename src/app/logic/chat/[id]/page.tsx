import { notFound } from "next/navigation";
import LogicApp from "@/features/logic-ai/LogicApp";

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();
  return <LogicApp key={id} initialConversationId={id} />;
}
