import type { Metadata } from "next";
import DocsPricingClient from "./DocsPricingClient";

export const metadata: Metadata = {
  alternates: { canonical: "/docs/pricing" },
  title: "API Pricing & Rate Card | Developer Docs | LIT",
  description:
    "Transparent INR and USD token rates for Logic Swift, Core, Prism, Forge and Apex via the LIT API gateway.",
};

export default function DocsPricingPage() {
  return <DocsPricingClient />;
}
