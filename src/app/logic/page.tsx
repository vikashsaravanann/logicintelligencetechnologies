import type { Metadata } from "next";
import LogicApp from "@/features/logic-ai/LogicApp";
import LogicPublicOverview from "@/features/logic-ai/LogicPublicOverview";
import { DesktopGate } from "@/features/logic-ai/desktop/DesktopGate";
import { getSignedInUser } from "@/lib/logic/server";
import { COMPANY } from "@/config/company";

export const metadata: Metadata = {
  title: "Logic Super Intelligence — Multimodal AI Workspace | Logic Intelligence Technologies",
  description:
    "Use Logic Super Intelligence (Logic Opus 0.1, Logic Cadence 0.1 & Logic Symphony 0.1) by Logic Intelligence Technologies for PDF/OCR reading, voice AI, deep research & coding.",
  keywords: [
    "Logic Super Intelligence",
    "Logic SI",
    "Logic Opus 0.1",
    "Logic Cadence 0.1",
    "Logic Symphony 0.1",
    "Logic Intelligence Technologies",
    "Multimodal AI assistant India",
    "Tamil Tanglish AI assistant",
  ],
  alternates: { canonical: "/logic" },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: COMPANY.displayName,
    url: `${COMPANY.websiteUrl}/logic`,
    title: "Logic Super Intelligence | Logic Intelligence Technologies",
    description:
      "Multimodal AI assistant featuring Logic Opus 0.1, Logic Cadence 0.1 and Logic Symphony 0.1 with scanned PDF reading, voice input, live research and token-based plans.",
    images: [{ url: `${COMPANY.websiteUrl}/assets/og-banner.jpg`, width: 1200, height: 630, alt: "Logic Super Intelligence" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Logic Super Intelligence | Logic Intelligence Technologies",
    description:
      "Logic Opus 0.1, Logic Cadence 0.1 & Logic Symphony 0.1 with PDF/OCR, voice & live research by Logic Intelligence Technologies.",
    images: [`${COMPANY.websiteUrl}/assets/og-banner.jpg`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
      "max-video-preview": -1,
    },
  },
};

export default async function LogicHome({
  searchParams,
}: {
  searchParams?: Promise<{ desktop?: string }>;
}) {
  const [user, sp] = await Promise.all([
    getSignedInUser(),
    searchParams ? searchParams : Promise.resolve({} as { desktop?: string }),
  ]);
  if (sp?.desktop === "1") {
    return <DesktopGate initiallyAuthenticated={Boolean(user)} />;
  }
  if (user) return <LogicApp />;
  return <LogicPublicOverview />;
}
