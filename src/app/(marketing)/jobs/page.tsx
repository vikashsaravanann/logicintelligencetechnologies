import type { Metadata } from "next";
import { jobPostings, SITE } from "@/lib/seo/schema";
import { getFilledRolesMap } from "@/lib/jobs/filled-roles";
import JobsClient from "./jobs-client";

// Filled-role badges refresh hourly, and at once when a role is filled (see invalidateFilledRolesCache).
export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Careers: 24 Hybrid Roles | Logic Intelligence Technologies",
  description:
    "Apply for Co-Founder, Executive Leadership, Director, Manager, Engineering, AI, Design, Sales, Marketing and HR roles at Logic Intelligence Technologies. All roles are hybrid.",
  alternates: { canonical: "/jobs" },
  openGraph: {
    title: "Careers at Logic Intelligence Technologies",
    description:
      "24 hybrid roles across 5 teams: Co-Founder, Executive Leadership, Directors & Heads, Managers & Leads, and Engineering & Staff.",
    url: `${SITE}/jobs`,
    type: "website",
    images: [
      {
        url: "/og/jobs.jpg",
        width: 1200,
        height: 630,
        alt: "Logic Intelligence Technologies Careers & Leadership",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Careers at Logic Intelligence Technologies",
    description: "24 hybrid roles across 5 teams. Open to applicants across India and worldwide.",
    images: ["/og/jobs.jpg"],
  },
};

export default async function JobsPage() {
  const filledRoles = await getFilledRolesMap();
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": jobPostings(new Set(Object.keys(filledRoles))),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <JobsClient filledRoles={filledRoles} />
    </>
  );
}
