import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireCapabilityPage } from "@/lib/auth/session";
import { getProjectView } from "@/lib/projects/view";
import { loadExtras } from "./load";
import { ProjectScreen } from "./ProjectScreen";

export const metadata: Metadata = { title: "Project | Admin | Logic Intelligence Technologies", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  await requireCapabilityPage("clients.read", `/admin/projects/${id}`);
  const project = await getProjectView(decodeURIComponent(id));
  if (!project || project.viewer !== "admin") notFound();
  return <ProjectScreen project={project} extras={await loadExtras(project)} today={new Date().toISOString()} />;
}
