import { pageMetadata } from "@/lib/seo/metadata";

export const metadata = pageMetadata({
  path: "/maintenance/plans",
  title: "Maintenance & Care Plans | Logic Intelligence Technologies",
  description: "Monthly maintenance plans for websites, software and AI systems built by Logic Intelligence Technologies: updates, monitoring, backups and support hours.",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
