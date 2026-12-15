import type { Metadata } from "next";
import { Poppins, JetBrains_Mono } from "next/font/google";
import ClientWidgets from "@/components/shared/client-widgets";
import "@/features/groundline/groundline.css";

// Groundline keeps its own typefaces. They are exposed under gl- variable
// names and applied only inside .gl-root, so the rest of the site is untouched.
const poppins = Poppins({
  variable: "--font-gl-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-gl-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500"],
  display: "swap",
});

const TITLE = "Groundline — Human-Guided Vision-to-Action AI | Logic Intelligence Technologies";
const DESCRIPTION =
  "Groundline by Logic Intelligence Technologies turns a product photo and a typed goal into structured, reviewable results. You stay in control of every action.";

export const metadata: Metadata = {
  title: { default: TITLE, template: "%s | Groundline" },
  description: DESCRIPTION,
  alternates: { canonical: "/groundline" },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    siteName: "Logic Intelligence Technologies",
    url: "/groundline",
    images: [{ url: "/groundline/groundline-approved-original.png", width: 1254, height: 1254, alt: "Groundline" }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/groundline/groundline-approved-original.png"],
  },
  icons: { icon: "/groundline/groundline-symbol-32.png", apple: "/groundline/groundline-symbol-180.png" },
};

export default function GroundlineLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div
        id="main-content"
        tabIndex={-1}
        className={`gl-root ${poppins.variable} ${jetbrainsMono.variable} w-full max-w-[100vw] overflow-x-hidden focus:outline-none`}
      >
        <div aria-hidden className="app-canvas" />
        {children}
      </div>
      <ClientWidgets />
    </>
  );
}
