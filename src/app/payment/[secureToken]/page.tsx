import type { Metadata } from "next";
import { getPaymentRequestByToken } from "@/lib/payments/db";
import { PaymentPortalClient } from "./components/PaymentPortalClient";
import { PaymentErrorCard } from "./components/PaymentErrorCard";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ secureToken: string }>;
}

function isPaymentExpired(expiresAt?: string | null): boolean {
  if (!expiresAt) return false;
  const expiresMs = new Date(expiresAt).getTime();
  return !isNaN(expiresMs) && expiresMs < Date.now();
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: "Secure Milestone Payment | Logic Intelligence Technologies",
    description: "Secure online milestone payment for Logic Intelligence Technologies engagements.",
    robots: { index: false, follow: false },
    referrer: "no-referrer",
  };
}

export default async function PaymentPage({ params }: Props) {
  const { secureToken } = await params;

  if (!secureToken || typeof secureToken !== "string") {
    return <PaymentErrorCard reason="invalid_token" />;
  }

  const paymentData = await getPaymentRequestByToken(secureToken);

  if (!paymentData) {
    return <PaymentErrorCard reason="not_found" token={secureToken} />;
  }

  // Check expiration
  if (isPaymentExpired(paymentData.request.expires_at)) {
    return <PaymentErrorCard reason="expired" token={secureToken} />;
  }

  return (
    <PaymentPortalClient
      paymentData={paymentData}
    />
  );
}
