import type { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { NewProjectForm } from "./NewProjectForm";

export const metadata: Metadata = { title: "New project | Admin | Logic Intelligence Technologies", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function NewProjectPage() {
  await requireCapabilityPage("clients.write", "/admin/projects/new");
  return <NewProjectForm />;
}
