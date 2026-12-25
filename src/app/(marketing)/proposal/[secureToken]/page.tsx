import { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabaseAdmin } from "@/lib/supabase/admin";
import ProposalViewerClient from "./components/ProposalViewerClient";
import BackButton from "@/components/navigation/back-button";
import { PrivateDocumentBrandHeader } from "@/components/shared/PrivateDocumentBrandHeader";

interface Props {
  params: Promise<{ secureToken: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { secureToken } = await params;
  return {
    title: "Client Proposal & Statement of Work | LIT",
    description: "Confidential technical proposal and implementation specification.",
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function ProposalPage({ params }: Props) {
  const { secureToken } = await params;

  const { data: proposal, error } = await supabaseAdmin
    .from("proposals")
    .select("id, secure_token, reference, status, title, client_name, client_company, client_email, timeline, pricing, currency, scope, deliverables, terms, expires_at, signer_name, approved_at")
    .eq("secure_token", secureToken)
    .maybeSingle();

  if (error || !proposal) {
    notFound();
  }

  // View tracking is recorded asynchronously by the client component on mount.
  return (
    <main
      id="main-content"
      tabIndex={-1}
      className="min-h-screen bg-white text-[var(--lit-ink,#121826)] selection:bg-[#E7F3FF] selection:text-[#1565C0] pt-28 sm:pt-36 pb-20 overflow-x-hidden"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 relative z-10">
        <div className="mb-6">
          <BackButton fallbackHref="/" label="Return to Home" inline />
        </div>
        <PrivateDocumentBrandHeader eyebrow="OFFICIAL CLIENT PROPOSAL" />
        <ProposalViewerClient proposal={proposal} />
      </div>
    </main>
  );
}
