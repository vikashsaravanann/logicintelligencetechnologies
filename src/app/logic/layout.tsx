import type { Metadata, Viewport } from "next";
import { COMPANY } from "@/config/company";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Logic Super Intelligence", template: "%s | Logic Super Intelligence" },
  description:
    "Logic Super Intelligence by Logic Intelligence Technologies — multimodal AI workspace with Logic Opus 0.1, Logic Cadence 0.1 and Logic Symphony 0.1.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: COMPANY.displayName,
    url: `${COMPANY.websiteUrl}/logic`,
    images: [
      {
        url: `${COMPANY.websiteUrl}/assets/logic-og-banner.jpg`,
        secureUrl: `${COMPANY.websiteUrl}/assets/logic-og-banner.jpg`,
        width: 1200,
        height: 630,
        type: "image/jpeg",
        alt: "Logic Super Intelligence",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: [`${COMPANY.websiteUrl}/assets/logic-og-banner.jpg`],
  },
  // "Add to Home Screen" / "Open as Web App" installs Logic Super Intelligence with its own icon;
  // the rest of the site keeps the company logo.
  manifest: "/logic-app/manifest.webmanifest",
  applicationName: "Logic Super Intelligence",
  appleWebApp: { capable: true, title: "Logic SI", statusBarStyle: "default" },
  icons: {
    icon: [
      { url: "/logic-app/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/logic-app/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/logic-app/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/logic-app/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
    shortcut: "/logic-app/favicon-32.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
  themeColor: "#ffffff",
};

export default function LogicRootLayout({ children }: { children: React.ReactNode }) {
  return <div id="main-content">{children}</div>;
}
