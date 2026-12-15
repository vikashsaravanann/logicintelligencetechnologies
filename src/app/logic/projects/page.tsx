import type { Metadata } from "next";
import LogicApp from "@/features/logic-ai/LogicApp";

export const metadata: Metadata = { title: "Projects" };

export default function ProjectsPage() {
  return <LogicApp initialView="projects" />;
}
