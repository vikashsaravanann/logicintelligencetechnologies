import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { stepOfSlug } from "@/lib/projects/steps";
import { ProjectTeam } from "../../components/ProjectTeam";
import { StepScreen } from "../../components/StepScreen";
import { openProjectPage } from "../../open-project";

type Props = { params: Promise<{ ref: string; step: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const step = stepOfSlug((await params).step);
  return { title: `${step?.title ?? "Your project"} | Logic Intelligence Technologies` };
}

/** One step in full screen. */
export default async function StepPage({ params }: Props) {
  const { ref, step } = await params;
  const known = stepOfSlug(step) ?? notFound();
  const view = await openProjectPage(ref, known.slug);
  return <StepScreen view={view} slug={known.slug} team={known.slug === "development" ? <ProjectTeam projectId={view.id} /> : null} />;
}
