import type { Metadata } from "next";
import { CorrectionPage } from "../../components/ContactPages";
import { openProjectPage, type RefParams } from "../../open-project";

export const metadata: Metadata = { title: "Request a correction | Logic Intelligence Technologies" };

export default async function Page({ params }: RefParams) {
  return <CorrectionPage view={await openProjectPage((await params).ref, "correction")} />;
}
