import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getPortalContext } from "@/lib/client-portal/data";
import { listClientProjects } from "@/lib/client-portal/documents";

export const metadata: Metadata = { title: "Project | Client Portal | Logic Intelligence Technologies", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** Older links to a project lead to the page with all its steps. */
export default async function ClientProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user } = await getPortalContext(`/client/projects/${encodeURIComponent(id)}`);
  const project = (await listClientProjects(user)).find((p) => p.id === id || p.reference === id);
  if (!project) notFound();
  redirect(project.href);
}
