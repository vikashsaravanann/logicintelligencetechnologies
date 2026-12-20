import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Contact Sales — Logic Console | Logic Intelligence Technologies",
  description:
    "Talk to Logic Intelligence Technologies about higher API limits, enterprise billing in INR, data-handling terms and dedicated support for Logic Super Intelligence.",
  alternates: { canonical: "/console/contact-sales" },
  openGraph: {
    title: "Contact Sales — Logic Console",
    description: "Higher API limits, enterprise billing and dedicated support for Logic Super Intelligence.",
    url: "/console/contact-sales",
    images: [{ url: "/og/console.jpg", width: 1200, height: 630, alt: "Logic Console" }],
  },
};

export default function ContactSalesLayout({ children }: { children: ReactNode }) {
  return children;
}
