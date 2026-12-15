import type { Metadata } from "next";
import { notFound } from "next/navigation";
import LogicApp from "@/features/logic-ai/LogicApp";

export const metadata: Metadata = { title: "Project" };

export default async function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();
  return <LogicApp key={id} initialView="project" initialProjectId={id} />;
}
