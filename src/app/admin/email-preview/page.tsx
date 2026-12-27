import { Metadata } from "next";
import { requireCapabilityPage } from "@/lib/auth/session";
import { AdminBackLink } from "../components/AdminBackLink";
import { AdminPageHeader } from "../components/ui";
import { EmailNavTabs } from "../emails/components/EmailNavTabs";
import {
  EMAIL_TEMPLATE_REGISTRY,
  renderTemplatePreview,
} from "@/lib/email/template-registry";
import { EmailPreviewGallery } from "../emails/components/TemplateGallery";

export const metadata: Metadata = {
  title: "Template previews | Admin | Logic Intelligence Technologies",
  description: "Every email that the website can send, with invented details.",
  robots: {
    index: false,
    follow: false,
  },
};

export const dynamic = "force-dynamic";

export default async function EmailPreviewPage() {
  await requireCapabilityPage("emails.read", "/admin/email-preview");

  const initialTemplates = Object.values(EMAIL_TEMPLATE_REGISTRY).map((t) => ({
    key: t.key,
    name: t.name,
    category: t.category,
    description: t.description,
    subject: t.subject,
    defaultSender: t.defaultSender,
    replyTo: t.replyTo,
  }));

  // Send only plain data to the client gallery (the registry entry also holds a render function).
  const rendered = await renderTemplatePreview("enterprise-checklist-invitation");
  const initialPreview = {
    key: rendered.key,
    name: rendered.name,
    category: rendered.category,
    description: rendered.description,
    subject: rendered.subject,
    defaultSender: rendered.defaultSender,
    replyTo: rendered.replyTo,
    html: rendered.html,
    plainText: rendered.plainText,
    links: rendered.links,
    brandLogo: rendered.brandLogo,
    htmlBytes: rendered.htmlBytes,
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6">
        <AdminPageHeader back={<AdminBackLink href="/admin/emails" label="Emails" />} title="Template previews" description={`Every email that the website can send (${initialTemplates.length}), with invented details.`} />

        <EmailNavTabs />

        <EmailPreviewGallery
          initialTemplates={initialTemplates}
          initialPreview={initialPreview}
        />
    </div>
  );
}
