import type { Metadata } from "next";
import DocsPricingClient from "./DocsPricingClient";

export const metadata: Metadata = {
  title: "API Pricing & Rate Card | Developer Docs | Logic Intelligence Technologies",
  description:
    "Transparent INR and USD token rates for Logic Opus 0.1, Logic Cadence 0.1, and Logic Symphony 0.1 via the Groq-backed LIT API gateway.",
};

export default function DocsPricingPage() {
  return <DocsPricingClient />;
}
