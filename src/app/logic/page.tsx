import type { Metadata } from "next";
import LogicApp from "@/features/logic-ai/LogicApp";
import LogicPublicOverview from "@/features/logic-ai/LogicPublicOverview";
import { DesktopGate } from "@/features/logic-ai/desktop/DesktopGate";
import { MobileWelcomeGate } from "@/features/logic-ai/mobile/MobileWelcomeGate";
import { db, getSignedInUser } from "@/lib/logic/server";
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
    images: [
      {
        url: `${COMPANY.websiteUrl}/assets/logic-og-banner.jpg`,
        secureUrl: `${COMPANY.websiteUrl}/assets/logic-og-banner.jpg`,
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "Logic Super Intelligence — Opening Workspace",
      },
      {
        url: `${COMPANY.websiteUrl}/assets/logic-og-banner.png`,
        secureUrl: `${COMPANY.websiteUrl}/assets/logic-og-banner.png`,
        width: 1200,
        height: 630,
        type: "image/png",
        alt: "Logic Super Intelligence — Opening Workspace",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Logic Super Intelligence | Logic Intelligence Technologies",
    description:
      "Logic Opus 0.1, Logic Cadence 0.1 & Logic Symphony 0.1 with PDF/OCR, voice & live research by Logic Intelligence Technologies.",
    images: [`${COMPANY.websiteUrl}/assets/logic-og-banner.jpg`],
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
  searchParams?: Promise<{ desktop?: string; mobile_app?: string; source?: string; replay_welcome?: string }>;
}) {
  const [user, sp] = await Promise.all([
    getSignedInUser(),
    searchParams ? searchParams : Promise.resolve({} as { desktop?: string; mobile_app?: string; source?: string; replay_welcome?: string }),
  ]);

  let initialAppOnboarded = false;
  if (user) {
    const { data: settingsRow } = await db
      .from("user_settings")
      .select("prefs")
      .eq("user_id", user.id)
      .maybeSingle();
    const prefs = (settingsRow?.prefs ?? {}) as { appOnboardedAt?: string | null };
    initialAppOnboarded = Boolean(prefs.appOnboardedAt);
  }

  if (sp?.desktop === "1") {
    return <DesktopGate initiallyAuthenticated={Boolean(user)} initialAppOnboarded={initialAppOnboarded} />;
  }
  if (
    sp?.mobile_app === "1" ||
    sp?.source === "ios-app" ||
    sp?.source === "ios-profile" ||
    sp?.source === "home-screen" ||
    sp?.replay_welcome === "1"
  ) {
    return <MobileWelcomeGate initiallyAuthenticated={Boolean(user)} initialAppOnboarded={initialAppOnboarded} />;
  }
  if (user) return <MobileWelcomeGate initiallyAuthenticated initialAppOnboarded={initialAppOnboarded} />;
  return <LogicPublicOverview />;
}
