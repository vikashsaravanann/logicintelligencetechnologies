import type { Metadata } from "next";
import { jobPostings, SITE } from "@/lib/seo/schema";
import { getFilledRolesMap } from "@/lib/jobs/filled-roles";
import JobsClient from "./jobs-client";

// Filled-role badges refresh every 5 minutes; no per-request rendering.
export const revalidate = 300;

export const metadata: Metadata = {
  title: "Leadership, Engineering & Team Careers | Logic Intelligence Technologies",
  description:
    "Apply for C-Suite, Director, Manager, Engineering, AI, Design, Sales, Digital Marketing, and HR roles at Logic Intelligence Technologies.",
  alternates: { canonical: "/jobs" },
  openGraph: {
    title: "Leadership, Engineering & Team Careers | Logic Intelligence Technologies",
    description:
      "24 open seats across Executive Leadership, Directors, Managers, and Core Specialists in Coimbatore & Hybrid/Remote.",
    url: `${SITE}/jobs`,
    type: "website",
    images: [
      {
        url: "/assets/og-banner.jpg",
        width: 1200,
        height: 630,
        alt: "Logic Intelligence Technologies Careers & Leadership",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Leadership & Team Careers | Logic Intelligence Technologies",
    description: "Explore 24 open leadership, engineering, growth, and operations roles.",
    images: ["/assets/og-banner.jpg"],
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
