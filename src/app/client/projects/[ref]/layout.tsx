import type { Metadata } from "next";
import type { ReactNode } from "react";
import { projectPath } from "@/lib/projects/steps";
import { ProjectFrame } from "../components/ProjectFrame";
import { openProjectPage, type RefParams } from "../open-project";

export const metadata: Metadata = { title: "Your project | Logic Intelligence Technologies", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

/** The pages of a project fill the whole screen, without the side menu of the workspace. The Admin and assigned staff may look at them. */
export default async function ProjectLayout({ children, params }: RefParams & { children: ReactNode }) {
  const { ref } = await params;
  const view = await openProjectPage(ref);
  return <ProjectFrame base={projectPath(view.ref)} reference={view.ref} title={view.title} viewer={view.viewer} steps={view.steps}>{children}</ProjectFrame>;
}
