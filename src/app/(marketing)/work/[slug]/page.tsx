import JsonLd from "@/components/seo/json-ld";
import { ORG_ID, SITE } from "@/lib/seo/schema";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProjectBySlug, portfolioProjects } from "@/data/portfolioData";
import { testimonials } from "@/data/testimonialsData";
import CaseStudyContent from "./case-study-content";

export function generateStaticParams() {
  return portfolioProjects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) return { title: "Project Not Found | Logic Intelligence Technologies" };

  const ogUrl = "/assets/og-banner.jpg";

  return {
    title: `${project.title} | Case Study | Logic Intelligence Technologies`,
    description: project.description,
    alternates: {
      canonical: `/work/${slug}`,
    },
    openGraph: {
      title: `${project.title} | Logic Intelligence Technologies`,
      description: project.description,
      images: [{ url: ogUrl, width: 1200, height: 630, alt: project.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${project.title} | Logic Intelligence Technologies`,
      description: project.description,
      images: [ogUrl],
    },
  };
}

export default async function WorkDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = getProjectBySlug(slug);
  if (!project) notFound();

  const linkedTestimonial = project.testimonialId
    ? testimonials.find((t) => t.id === project.testimonialId)
    : undefined;

  return (
    <>
      <JsonLd
        data={{
          "@type": "CreativeWork",
          "@id": `${SITE}/work/${project.slug}#casestudy`,
          name: `${project.title} — case study`,
          headline: project.title,
          url: `${SITE}/work/${project.slug}`,
          image: project.image.startsWith("http") ? project.image : `${SITE}${project.image}`,
          creator: { "@id": ORG_ID },
          publisher: { "@id": ORG_ID },
          genre: "Case study",
        }}
      />
      <CaseStudyContent project={project} linkedTestimonial={linkedTestimonial} />
    </>
  );
}
