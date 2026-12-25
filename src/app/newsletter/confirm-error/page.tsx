import { ConfirmationCard } from "@/components/newsletter/confirmation-card";

export const metadata = { title: "Subscription Not Confirmed | Logic Intelligence Technologies", robots: { index: false, follow: false } };

export default async function NewsletterConfirmErrorPage({ searchParams }: { searchParams: Promise<{ reason?: string }> }) {
  const notSaved = (await searchParams).reason === "not-saved";
  return (
    <ConfirmationCard
      ok={false}
      title={notSaved ? "We could not save your confirmation" : "This link is no longer valid"}
      text={
        notSaved
          ? "Something went wrong on our side. Please open the link in your email again in a few minutes."
          : "Confirmation links work for 72 hours. Please enter your email address in the newsletter form at the bottom of our website to receive a new link."
      }
    />
  );
}
