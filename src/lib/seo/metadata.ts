import type { Metadata } from "next";
import { COMPANY } from "@/config/company";

const OG_IMAGE = "/assets/og-banner.jpg";

/** Search results show about 65 characters. The company name is added in full when it fits, otherwise as LIT. */
export function pageTitle(name: string, max = 65): string {
  const clean = name.replace(/\s+/g, " ").trim();
  for (const end of [" | Logic Intelligence Technologies", " | LIT", ""]) {
    if (clean.length + end.length <= max) return clean + end;
  }
  const cut = clean.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(" ")).replace(/[\s:,&|–-]+$/, "");
}

type PageMetaInput = {
  /** Path from the site root, e.g. "/pricing". Becomes the canonical URL. */
  path: string;
  title: string;
  description: string;
  image?: string;
  noindex?: boolean;
};

/**
 * One place to build page metadata so every public page gets its own canonical,
 * Open Graph and Twitter tags. The root layout deliberately sets no canonical:
 * an inherited canonical would point every page at the homepage.
 */
export function pageMetadata({ path, title, description, image = OG_IMAGE, noindex }: PageMetaInput): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      locale: "en_IN",
      siteName: COMPANY.legalName,
      url: path,
      title,
      description,
      images: [{ url: image, width: 1200, height: 630, alt: title }],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
    ...(noindex ? { robots: { index: false, follow: false } } : {}),
  };
}

/** Keep meta descriptions inside the ~160-character window search engines display. */
export function clampDescription(text: string, max = 160): string {
  const clean = text.replace(/\s+/g, " ").trim();
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1);
  const sentence = cut.lastIndexOf(". ");
  if (sentence > 80) return cut.slice(0, sentence + 1);
  return `${cut.slice(0, cut.lastIndexOf(" "))}…`;
}
