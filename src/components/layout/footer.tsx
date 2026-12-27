"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { COMPANY, whatsappChatUrl } from "@/config/company";
import { CookiePreferencesButton } from "@/components/legal/CookiePreferencesModal";

const helpLinks = [
  { href: "/contact", label: "Contact" },
  { href: "/book-consultation", label: "Book Consultation — ₹49" },
  { href: "/pricing", label: "Pricing" },
  { href: "/docs", label: "Developer Docs" },
  { href: "/console", label: "Developer Console" },
  { href: "/downloads", label: "CLI & Downloads" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms and Conditions" },
  { href: "/dpa", label: "DPA" },
  { href: "/acceptable-use", label: "Acceptable Use" },
  { href: "/refund-policy", label: "Refund Policy" },
  { href: "/delivery-policy", label: "Service Delivery Policy" },
  { href: "/cookie-policy", label: "Cookie Policy" },
  { href: "/accessibility", label: "Accessibility" },
  { href: "/ai-transparency", label: "AI Transparency" },
  { href: "/data-retention", label: "Data Retention" },
];

const footerlessRouteRoots = [
  "/admin",
  "/staff",
  "/client",
  "/quotation",
  "/order",
  "/proposal",
  "/enterprise-checklist",
  "/engagement",
  "/payment",
  "/handover",
  "/agreement",
  "/onboard",
  "/onboarding",
  "/reset-password",
  "/auth",
  "/logic",
  "/settings",
];

const socialButtons = [
  {
    label: "Logic Intelligence Technologies on Instagram",
    title: "Instagram Highlights",
    href: COMPANY.instagramUrl,
    icon: "/images/social/instagram-circle.png",
  },
  {
    label: "Connect with Logic Intelligence Technologies on LinkedIn",
    title: "LinkedIn Official Profile",
    href: COMPANY.linkedinUrl,
    icon: "/images/social/linkedin-circle.png",
  },
  {
    label: "Chat with Logic Intelligence Technologies on WhatsApp",
    title: `WhatsApp (+91 75500 67712)`,
    href: whatsappChatUrl(),
    icon: "/images/social/whatsapp-circle.png",
  },
  {
    label: "Email Logic Intelligence Technologies",
    title: `Email (${COMPANY.email})`,
    href: `mailto:${COMPANY.email}`,
    icon: "/images/social/email-circle.png",
  },
];

export default function Footer() {
  const pathname = usePathname();
  const normalizedPath = pathname?.toLowerCase() ?? "";
  const isFooterlessRoute = footerlessRouteRoots.some(
    (routeRoot) => normalizedPath === routeRoot || normalizedPath.startsWith(`${routeRoot}/`)
  );
  if (isFooterlessRoute) {
    return null;
  }

  return (
    <footer className="relative z-20 mt-auto border-t border-[#DFE7EF] bg-[#F8FAFC] text-[#121826]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 lg:py-12">
        {/* Top Legal & Navigation Strip */}
        <nav
          aria-label="Help and legal"
          data-testid="footer-legal"
          className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pb-6 text-xs sm:gap-x-6 sm:text-sm"
        >
          {helpLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="font-semibold text-[#121826] underline decoration-[#CBD5E1] decoration-1 underline-offset-4 transition-colors hover:text-[#1565C0] hover:decoration-[#1565C0]"
            >
              {link.label}
            </Link>
          ))}
          <Link
            href="/security"
            className="inline-flex items-center gap-1 font-semibold text-[#121826] underline decoration-[#CBD5E1] decoration-1 underline-offset-4 transition-colors hover:text-[#1565C0] hover:decoration-[#1565C0]"
          >
            <ShieldCheck aria-hidden="true" className="size-3.5 sm:size-4 text-[#1565C0]" />
            Security
          </Link>
          <CookiePreferencesButton
            label="Your privacy choices"
            className="inline-flex items-center gap-1 font-semibold text-[#121826] underline decoration-[#CBD5E1] decoration-1 underline-offset-4 transition-colors hover:text-[#1565C0] hover:decoration-[#1565C0]"
          />
        </nav>

        {/* Main 3-Column CSC-Style Editorial Grid */}
        <div className="grid gap-10 border-t border-[#DFE7EF] pt-8 md:grid-cols-3 md:gap-8">
          {/* LEFT — Stay Connected */}
          <section
            data-testid="footer-connect"
            aria-label="Stay connected"
            className="flex flex-col items-center text-center md:items-start md:text-left"
          >
            <h2 className="text-sm font-bold text-[#121826]">Stay Connected</h2>
            <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#52677C] sm:text-sm">
              Connect with Logic&nbsp;Intelligence&nbsp;Technologies for custom websites, omnichannel AI chatbots (WhatsApp, Instagram, Messenger, Discord, Telegram), and SaaS platforms.
            </p>
            <ul data-testid="footer-social" className="mt-4 flex flex-wrap items-center gap-3">
              {socialButtons.map((item) => {
                const isExternal = item.href.startsWith("http");
                return (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      target={isExternal ? "_blank" : undefined}
                      rel={isExternal ? "noopener noreferrer me" : undefined}
                      aria-label={item.label}
                      title={item.title}
                      className="inline-block transition-transform duration-200 hover:scale-105 active:scale-95"
                    >
                      <Image
                        src={item.icon}
                        alt={item.title}
                        width={42}
                        height={42}
                        className="rounded-full shadow-xs border border-[#DFE7EF] bg-white object-cover"
                      />
                    </a>
                  </li>
                );
              })}
            </ul>
            <Link
              href="/book-consultation"
              className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-[#121826] px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E293B]"
            >
              Book Consultation
            </Link>
          </section>

          {/* CENTER — Company Overview */}
          <section
            data-testid="footer-info"
            aria-label="About Logic Intelligence Technologies"
            className="flex flex-col items-center text-center"
          >
            <h2 className="text-sm font-bold text-[#121826]">
              Engineering Systems That Scale
            </h2>
            <p className="mt-2 max-w-md text-xs leading-relaxed text-[#52677C] sm:text-sm">
              Logic&nbsp;Intelligence&nbsp;Technologies designs and builds production web applications, voice intelligence systems, Health Care platforms, and omnichannel AI agents with zero-trust security, row-level isolation, and predictable milestone delivery.
            </p>
            <p className="mt-3 font-mono text-xs font-semibold tracking-[0.18em] text-[#1565C0] uppercase">
              Logic. Intelligence. Scale.
            </p>
          </section>

          {/* RIGHT — Uploaded Circular Logo Identity Card */}
          <section
            data-testid="footer-brand"
            aria-label="Logic Intelligence Technologies identity"
            className="flex flex-col items-center text-center"
          >
            <div className="flex w-full max-w-xs flex-col items-center rounded-2xl border border-[#DFE7EF] bg-white p-5 text-center shadow-xs">
              <Image
                src="/images/logos/circular/lit-company-uploaded.png"
                alt={COMPANY.legalName}
                width={68}
                height={68}
                className="rounded-full border border-[#DFE7EF] bg-white object-cover"
              />
              <p className="mt-3 text-sm font-semibold text-[#121826]">
                {COMPANY.nameOnOneLine}
              </p>
              <p className="mt-1 text-xs text-[#52677C]">
                {COMPANY.location.addressLine}, {COMPANY.location.city}, {COMPANY.location.state}
              </p>
              <p className="mt-1 font-mono text-[10px] font-medium tracking-wide text-[#64748B] sm:text-xs">
                {COMPANY.registration.msmeUdyamNumber}
              </p>
            </div>
          </section>
        </div>

        {/* Bottom Copyright Strip */}
        <div className="mt-8 flex flex-col items-center gap-1.5 border-t border-[#DFE7EF] pt-5 text-center text-[10px] leading-relaxed text-[#64748B] sm:flex-row sm:justify-between sm:text-xs">
          <p>&copy; {new Date().getFullYear()} {COMPANY.nameOnOneLine}. All rights reserved.</p>
          <p className="font-mono">
            Engineered in Coimbatore, India &middot; {COMPANY.email}
          </p>
        </div>
      </div>
    </footer>
  );
}
