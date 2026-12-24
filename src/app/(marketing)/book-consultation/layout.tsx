import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  path: "/book-consultation",
  title: "Book a ₹49 Consultation | Logic Intelligence Technologies",
  description: "Book a ₹49 consultation with Logic Intelligence Technologies. Share your requirements, pay online and receive a written quotation.",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
