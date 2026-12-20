import type { Metadata } from "next";
import DocsPricingClient from "./DocsPricingClient";

export const metadata: Metadata = {
  alternates: { canonical: "/docs/pricing" },
  title: "API Pricing & Rate Card | Developer Docs | Logic Intelligence Technologies",
  description:
    "Transparent INR and USD token rates for Logic Swift 1.0, Logic Core 1.0, and Logic Apex 1.0 via the Groq-backed LIT API gateway.",
};

export default function DocsPricingPage() {
  return <DocsPricingClient />;
}
