import type { Metadata } from "next";
import { SupportPage } from "../../components/ContactPages";
import { openProjectPage, type RefParams } from "../../open-project";

export const metadata: Metadata = { title: "Support | Logic Intelligence Technologies" };

export default async function Page({ params }: RefParams) {
  return <SupportPage view={await openProjectPage((await params).ref, "support")} />;
}
