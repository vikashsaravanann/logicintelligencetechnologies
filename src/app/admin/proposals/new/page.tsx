import { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import NewProposalForm from "./proposal-form";

export const metadata: Metadata = {
  title: "Digital Proposal Creator | Admin | Logic Intelligence Technologies",
  description: "Write a new proposal for a client.",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function NewProposalPage() {
  await requireCapabilityPage("proposals.write", "/admin/proposals/new");
  return <NewProposalForm />;
}
