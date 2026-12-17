import * as React from "react";
import { COMPANY } from "@/config/company";
import {
  EMAIL_DESIGNS,
  PushEmailTemplate,
  PopEmailTemplate,
  type EmailDesign,
} from "./email-design";
import { EmailFooter } from "./email-footer";
import { EmailHeader } from "./email-header";
import { TEMPLATE_A, TemplateAShell } from "@/lib/email/templates/templateA";
import {
  TemplateBShell,
  type TemplateBEnvelopeSlipRow,
  type TemplateBEspressoRow,
} from "@/lib/email/templates/templateB";
import type {
  EmailBrandLogo,
  EmailTemplateKind,
  WebsiteEmailFooterProps,
} from "@/lib/email/components/WebsiteEmailFooter";

export interface EmailLayoutProps {
  children: React.ReactNode;
  preview?: string;
  design?: EmailDesign;
  template?: EmailTemplateKind;
  brandLogo?: EmailBrandLogo;
  // Template A (IMG_7350 Coral & Cream Editorial)
  eyebrow?: string;
  heroTitle?: string;
  heroPhoto?: string;
  heroCaption?: string;
  photoOverlayTitle?: string;
  photoOverlaySubtitle?: string;
  photoOverlayCopy?: string;
  photoOverlayCtaLabel?: string;
  photoOverlayCtaHref?: string;
  // Template B (IMG_7351 Blush, Ivory & Espresso Luxury)
  heroHeadline?: string;
  heroScriptLine?: string;
  heroCtaLabel?: string;
  heroCtaHref?: string;
  sectionScriptHeading?: string;
  envelopeSlip?: { title: string; rows: TemplateBEnvelopeSlipRow[] };
  envelopeFootnote?: string;
  showThreeTileStrip?: boolean;
  espressoScriptHeading?: string;
  espressoRows?: TemplateBEspressoRow[];
}

export const EmailLayout = ({
  children,
  preview,
  design = "transactional",
  template,
  brandLogo = "lit",
  eyebrow,
  heroTitle,
  heroPhoto,
  heroCaption,
  photoOverlayTitle = "Logic Super Intelligence",
  photoOverlaySubtitle = "Opus 0.1 · Cadence 0.1 · Symphony 0.1",
  photoOverlayCopy = "Multimodal AI workspace, engineering portals, and real-time voice systems — built in Coimbatore.",
  photoOverlayCtaLabel = "VIEW WORKSPACE",
  photoOverlayCtaHref = `${COMPANY.websiteUrl}/logic`,
  heroHeadline,
  heroScriptLine,
  heroCtaLabel = "OPEN PORTAL",
  heroCtaHref = `${COMPANY.websiteUrl}/logic`,
  sectionScriptHeading,
  envelopeSlip,
  envelopeFootnote,
  showThreeTileStrip = true,
  espressoScriptHeading = "Key Details",
  espressoRows,
}: EmailLayoutProps) => {
  const resolvedTemplate: EmailTemplateKind =
    template ?? EMAIL_DESIGNS[design]?.defaultTemplate ?? "A";

  let extractedSubBrand: string | undefined;
  let extractedFooterProps: WebsiteEmailFooterProps = {};

  const filteredChildren: React.ReactNode[] = [];
  for (const child of React.Children.toArray(children)) {
    if (React.isValidElement(child) && child.type === EmailHeader) {
      const p = child.props as { subBrand?: string };
      if (p.subBrand) extractedSubBrand = p.subBrand;
      continue;
    }
    if (React.isValidElement(child) && child.type === EmailFooter) {
      const p = child.props as WebsiteEmailFooterProps;
      extractedFooterProps = {
        unsubscribeUrl: p.unsubscribeUrl,
        signature: p.signature,
        msmeRegistration: p.msmeRegistration,
        registeredAddress: p.registeredAddress,
      };
      continue;
    }
    filteredChildren.push(child);
  }

  const defaultEyebrow =
    eyebrow ||
    extractedSubBrand ||
    (brandLogo === "logic-si" ? "Logic Super Intelligence" : COMPANY.legalName);

  const shell =
    resolvedTemplate === "B" ? (
      <TemplateBShell
        preview={preview}
        brandLogo={brandLogo}
        heroHeadline={heroHeadline || extractedSubBrand || "Verified Update"}
        heroScriptLine={heroScriptLine ?? (brandLogo === "logic-si" ? "Logic Super Intelligence" : "from Logic Intelligence Technologies")}
        heroCtaLabel={heroCtaLabel}
        heroCtaHref={heroCtaHref}
        sectionScriptHeading={sectionScriptHeading ?? "Overview"}
        envelopeSlip={envelopeSlip}
        envelopeFootnote={envelopeFootnote}
        showThreeTileStrip={showThreeTileStrip}
        espressoScriptHeading={espressoScriptHeading}
        espressoRows={espressoRows}
        footerProps={extractedFooterProps}
      >
        {filteredChildren}
      </TemplateBShell>
    ) : (
      <TemplateAShell
        preview={preview}
        brandLogo={brandLogo}
        headerHref={heroCtaHref}
        eyebrow={defaultEyebrow}
        heroTitle={heroTitle}
        heroPhoto={heroPhoto ?? TEMPLATE_A.assets.heroWorkspace}
        heroCaption={heroCaption}
        photoOverlayTitle={photoOverlayTitle}
        photoOverlaySubtitle={photoOverlaySubtitle}
        photoOverlayCopy={photoOverlayCopy}
        photoOverlayCtaLabel={photoOverlayCtaLabel}
        photoOverlayCtaHref={photoOverlayCtaHref}
        footerProps={extractedFooterProps}
      >
        {filteredChildren}
      </TemplateAShell>
    );

  return (
    <>
      <PushEmailTemplate value={{ template: resolvedTemplate, brandLogo }} />
      {shell}
      <PopEmailTemplate />
    </>
  );
};

export default EmailLayout;
