import type { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { readProjects } from "@/lib/admin/projects";
import type { ProjectFilter } from "@/lib/admin/projects-pure";
import { ProjectsList } from "./ProjectsList";

export const metadata: Metadata = {
  title: "Projects | Admin | Logic Intelligence Technologies",
  description: "Every project, the step it is on, and what waits for you.",
  robots: { index: false, follow: false },
};
export const dynamic = "force-dynamic";

const FILTERS: readonly string[] = ["all", "mine", "client", "finished"];

export default async function AdminProjectsPage({ searchParams }: { searchParams: Promise<{ show?: string; q?: string }> }) {
  await requireCapabilityPage("clients.read", "/admin/projects");
  const { show = "all", q = "" } = await searchParams;
  return <ProjectsList rows={await readProjects()} filter={(FILTERS.includes(show) ? show : "all") as ProjectFilter} search={String(q).slice(0, 100)} now={new Date()} />;
}
