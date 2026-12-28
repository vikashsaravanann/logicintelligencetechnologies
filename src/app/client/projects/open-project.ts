import "server-only";
import { cache } from "react";
import { notFound } from "next/navigation";
import { getPortalContext } from "@/lib/client-portal/data";
import { projectPath, type StepSlug } from "@/lib/projects/steps";
import { getProjectView, type ProjectView } from "@/lib/projects/view";

const read = cache((ref: string) => getProjectView(ref));

/**
 * The project of a page. A visitor who is not signed in goes to the login page and comes back afterwards; a project
 * that is not his does not exist for him. Every page asks for itself, because Next.js can render a page without
 * running its layout again.
 */
export async function openProjectPage(ref: string, page?: StepSlug | "correction" | "support"): Promise<ProjectView> {
  await getPortalContext(projectPath(ref, page));
  return (await read(ref)) ?? notFound();
}
export type RefParams = { params: Promise<{ ref: string }> };
