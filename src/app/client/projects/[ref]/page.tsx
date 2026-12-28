import { redirect } from "next/navigation";
import { projectPath } from "@/lib/projects/steps";
import { openProjectPage, type RefParams } from "../open-project";

/** The address of a project leads to today's step. */
export default async function ProjectPage({ params }: RefParams) {
  const view = await openProjectPage((await params).ref);
  redirect(projectPath(view.ref, view.today.slug));
}
