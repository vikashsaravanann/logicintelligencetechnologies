import type { Metadata } from "next";
import { COMPANY } from "@/config/company";
import { breadcrumb, SITE, ORG_ID } from "@/lib/seo/schema";
import { OPEN_ROLES } from "@/data/jobsRolesData";
import { getFilledRolesMap } from "@/lib/jobs/filled-roles";
import JobsClient from "./jobs-client";

export const dynamic = "force-dynamic";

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
    "@graph": [
      breadcrumb([
        { name: "Home", path: "/" },
        { name: "Leadership & Careers", path: "/jobs" },
      ]),
      ...OPEN_ROLES.slice(0, 12).map((role) => ({
        "@type": "JobPosting",
        title: role.title,
        description: role.summary,
        employmentType: role.location.includes("Remote") ? "CONTRACTOR" : "FULL_TIME",
        hiringOrganization: {
          "@id": ORG_ID,
          name: COMPANY.legalName,
          sameAs: SITE,
        },
        jobLocation: {
          "@type": "Place",
          address: {
            "@type": "PostalAddress",
            addressLocality: "Coimbatore",
            addressRegion: "Tamil Nadu",
            addressCountry: "IN",
          },
        },
      })),
    ],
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
