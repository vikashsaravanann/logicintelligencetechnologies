import type { Metadata } from "next";

export const LOGIC_VOICE_NAV = [
  { href: "/logicvoice", label: "Overview" },
  { href: "/logicvoice/features", label: "Features" },
  { href: "/logicvoice/how-it-works", label: "How it works" },
  { href: "/logicvoice/benefits", label: "Benefits" },
  { href: "/logicvoice/use-cases", label: "Use cases" },
  { href: "/logicvoice/integrations", label: "Integrations" },
  { href: "/logicvoice/security", label: "Security" },
  { href: "/logicvoice/docs", label: "Docs" },
] as const;

/** Metadata for a Logic Voice page; canonical paths are relative to the site metadataBase. */
export function lvMetadata(path: string, title: string, description: string): Metadata {
  const fullTitle = `${title} | Logic Voice by Logic Intelligence Technologies`;
  return {
    title: fullTitle,
    description,
    alternates: { canonical: path },
    openGraph: {
      title: fullTitle,
      description,
      url: path,
      siteName: "Logic Intelligence Technologies",
      images: [{ url: "/assets/og-banner.jpg", width: 1200, height: 630, alt: "Logic Voice" }],
    },
    twitter: { card: "summary_large_image", title: fullTitle, description, images: ["/assets/og-banner.jpg"] },
  };
}
