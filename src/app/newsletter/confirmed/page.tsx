import { ConfirmationCard } from "@/components/newsletter/confirmation-card";

export const metadata = { title: "Subscription Confirmed | Logic Intelligence Technologies", robots: { index: false, follow: false } };

export default function NewsletterConfirmedPage() {
  return (
    <ConfirmationCard
      ok
      title="Your subscription is confirmed"
      text="Thank you for confirming your email address. You will receive our newsletter from now on. Every issue has a link to unsubscribe."
    />
  );
}
