"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import {
  Mail,
  MessageCircle,
  Bot,
  ShieldCheck,
} from "lucide-react";
import { COMPANY } from "@/config/company";

const InstagramIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/></svg>
);

const LinkedinIcon = ({ className }: { className?: string }) => (
  <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}><path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/></svg>
);

const helpLinks = [
  { href: "/help-center", label: "Help & FAQ" },
  { href: "/contact", label: "Contact" },
  { href: "/pricing", label: "Pricing" },
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms and Conditions" },
];

const footerlessRouteRoots = [
  "/admin",
  "/staff",
  "/client",
  "/quotation",
  "/proposal",
  "/engagement",
  "/payment",
  "/handover",
  "/onboard",
  "/onboarding",
];

const socialButtons = [
  {
    label: "Join LIT WhatsApp Community",
    title: "WhatsApp Community Group",
    href: COMPANY.whatsappGroupUrl,
    icon: MessageCircle,
    bg: "bg-[#25D366]/10 text-[#128C7E] border-[#25D366]/30 hover:bg-[#25D366] hover:text-white",
  },
  {
    label: "Chat with 24/7 LIT AI Assistant",
    title: `24/7 WhatsApp Assistant (${COMPANY.phone})`,
    href: `https://wa.me/${COMPANY.whatsappNumber}?text=Hi`,
    icon: Bot,
    bg: "bg-[#1565C0]/10 text-[#1565C0] border-[#1565C0]/25 hover:bg-[#1565C0] hover:text-white",
  },
  {
    label: "Connect with Logic Intelligence Technologies on LinkedIn",
    title: "LinkedIn Official Profile",
    href: COMPANY.linkedinUrl,
    icon: LinkedinIcon,
    bg: "bg-[#0A66C2]/10 text-[#0A66C2] border-[#0A66C2]/25 hover:bg-[#0A66C2] hover:text-white",
  },
  {
    label: "Logic Intelligence Technologies on Instagram",
    title: "Instagram Highlights",
    href: COMPANY.instagramUrl,
    icon: InstagramIcon,
    bg: "bg-[#E1306C]/10 text-[#C13584] border-[#E1306C]/25 hover:bg-[#E1306C] hover:text-white",
  },
  {
    label: "Email Logic Intelligence Technologies",
    title: `Email (${COMPANY.email})`,
    href: `mailto:${COMPANY.email}`,
    icon: Mail,
    bg: "bg-slate-100 text-[#121826] border-[#DFE7EF] hover:bg-[#121826] hover:text-white",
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
    <footer className="mt-auto border-t border-[#DFE7EF] bg-[#F8FAFC] text-[#121826]">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-10 lg:py-12">
        {/* Top Help & Legal Navigation Strip */}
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
        </nav>

        {/* Main 3-Column Editorial Grid */}
        <div className="grid gap-10 border-t border-[#DFE7EF] pt-8 md:grid-cols-3 md:gap-8">
          {/* LEFT — Stay Connected */}
          <section
            data-testid="footer-connect"
            aria-label="Stay connected"
            className="flex flex-col items-center text-center md:items-start md:text-left"
          >
            <h2 className="text-sm font-bold text-[#121826]">Stay Connected</h2>
            <p className="mt-2 max-w-xs text-xs leading-relaxed text-[#52677C] sm:text-sm">
              Connect with Logic Intelligence Technologies for full-stack software architecture, healthcare platforms, and production AI systems.
            </p>
            <ul data-testid="footer-social" className="mt-4 flex flex-wrap items-center gap-2.5">
              {socialButtons.map((item) => {
                const Icon = item.icon;
                const isExternal = item.href.startsWith("http");
                return (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      target={isExternal ? "_blank" : undefined}
                      rel={isExternal ? "noopener noreferrer" : undefined}
                      aria-label={item.label}
                      title={item.title}
                      className={`inline-flex size-10 items-center justify-center rounded-full border transition-all duration-200 hover:scale-105 active:scale-95 ${item.bg}`}
                    >
                      <Icon className="size-4" aria-hidden="true" />
                    </a>
                  </li>
                );
              })}
            </ul>
            <Link
              href="/free-demo"
              className="mt-4 inline-flex h-11 items-center justify-center rounded-xl bg-[#121826] px-6 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E293B]"
            >
              Request Free Demo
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
              Logic Intelligence Technologies designs and builds production web applications, voice intelligence systems, healthcare OS platforms, and automated workflows with zero-trust security, row-level isolation, and predictable milestone delivery.
            </p>
            <p className="mt-3 font-mono text-xs font-semibold tracking-[0.18em] text-[#1565C0] uppercase">
              Logic. Intelligence. Scale.
            </p>
          </section>

          {/* RIGHT — LIT Identity Card */}
          <section
            data-testid="footer-brand"
            aria-label="Logic Intelligence Technologies identity"
            className="flex flex-col items-center text-center"
          >
            <div className="flex w-full max-w-xs flex-col items-center rounded-2xl border border-[#DFE7EF] bg-white p-5 text-center shadow-xs">
              <Image
                src="/images/logos/circular/lit-company-256.png"
                alt={COMPANY.legalName}
                width={48}
                height={48}
                className="rounded-full border border-[#DFE7EF]"
              />
              <p className="mt-3 text-sm font-semibold text-[#121826]">
                {COMPANY.legalName}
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
          <p>&copy; {new Date().getFullYear()} {COMPANY.legalName}. All rights reserved.</p>
          <p className="font-mono">
            Engineered in Coimbatore, India &middot; {COMPANY.email}
          </p>
        </div>
      </div>
    </footer>
  );
}
