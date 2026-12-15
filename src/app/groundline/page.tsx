import JsonLd from "@/components/seo/json-ld";
import { groundlineProductNode } from "@/lib/seo/schema";
import { AppHeader } from "@/features/groundline/components/layout/AppHeader";
import { Hero } from "@/features/groundline/components/landing/Hero";
import { Workflow } from "@/features/groundline/components/landing/Workflow";
import { Safety } from "@/features/groundline/components/landing/Safety";
import { ProductIntro } from "@/features/groundline/components/landing/ProductIntro";
import { Features } from "@/features/groundline/components/landing/Features";
import { Architecture } from "@/features/groundline/components/landing/Architecture";
import { CreatorPreview } from "@/features/groundline/components/landing/CreatorPreview";
import { FinalCTA } from "@/features/groundline/components/landing/FinalCTA";

export default function Home() {
  return (
    <>
      <JsonLd data={groundlineProductNode()} />
      <AppHeader />
      <main>
        <Hero />
        <ProductIntro />
        <Workflow />
        <Features />
        <Architecture />
        <Safety />
        <CreatorPreview />
        <FinalCTA />
      </main>
    </>
  );
}
