import type { Metadata, Viewport } from "next";
import { redirect } from "next/navigation";
import { getSignedInUser } from "@/lib/logic/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "Logic Super Intelligence", template: "%s | Logic Super Intelligence" },
  description: "Logic Super Intelligence, the assistant from Logic Intelligence Technologies.",
  robots: { index: false, follow: false, nocache: true },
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

export default async function LogicLayout({ children }: { children: React.ReactNode }) {
  const user = await getSignedInUser();
  // The middleware already sends signed-out visitors to /login?next=…; this is the backstop.
  if (!user) redirect("/login?next=%2Flogic%2Fnew");
  return <div id="main-content">{children}</div>;
}
