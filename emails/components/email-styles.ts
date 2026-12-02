import { COMPANY } from "@/config/company";

/**
 * LIT EMAIL — CSC Circle Meraki Editorial Design System
 * Clean white card (#FFFFFF) on soft editorial canvas (#F8FAFC),
 * crisp system UI typography, single-line LIT wordmark, high-contrast CTAs,
 * and clean governance footer without external font/icon dependencies.
 */
export const EMAIL = {
  version: "LIT EMAIL v4 (CSC Editorial)",
  width: 600,
  logoUrl: `${COMPANY.websiteUrl}/images/logos/circular/lit-company-uploaded.png`,
  assetUrl: `${COMPANY.websiteUrl}/images/logos/circular`,
  siteUrl: COMPANY.websiteUrl,
  company: COMPANY.displayName,
  companyFull: COMPANY.displayName.toUpperCase(),
  msmeRegistration: COMPANY.registration.msmeUdyamNumber,
  registeredAddress: COMPANY.address,
  supportEmail: COMPANY.supportEmail,
  colors: {
    pageBg: "#F8FAFC",
    cardBg: "#FFFFFF",
    cardBorder: "#DFE7EF",
    border: "#DFE7EF",
    surfaceMuted: "#F8FAFC",
    surfaceBorder: "#DFE7EF",
    divider: "#E2E8F0",

    inkPrimary: "#121826",
    text: "#121826",
    body: "#334155",
    muted: "#52677C",
    faint: "#64748B",

    orange: "#121826",
    orangeHero: "#121826",
    yellow: "#F59E0B",
    softYellow: "#FEF3C7",
    blue: "#1565C0",
    sky: "#0284C7",
    purple: "#1565C0",
    navy: "#0B2545",
    charcoal: "#121826",

    primary: "#121826",
    ctaBg: "#121826",
    ctaText: "#FFFFFF",
    ctaSecondaryBg: "#F8FAFC",
    ctaSecondaryText: "#121826",
    ctaSecondaryBorder: "#DFE7EF",

    link: "#1565C0",
    linkAccent: "#1565C0",
    accent: "#1565C0",
    softBg: "#F8FAFC",
    tintBg: "#F8FAFC",

    successBg: "#ECFDF5",
    successText: "#065F46",
    successBorder: "#A7F3D0",
    warningBg: "#FFFBEB",
    warningText: "#92400E",
    warningBorder: "#FDE68A",
    alertBg: "#FEF2F2",
    alertText: "#991B1B",
    alertBorder: "#FECACA",

    footerBg: "#F8FAFC",
    footerText: "#52677C",
    footerHeading: "#121826",
    footerBorder: "#DFE7EF",
    footerLink: "#121826",
  },
  fontSerif: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  fontSans: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  font: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif',
  fontMono: '"Courier New", ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
  socials: [
    { name: "LinkedIn", icon: "linkedin", href: COMPANY.linkedinUrl },
    { name: "Instagram", icon: "instagram", href: COMPANY.instagramUrl },
    { name: "X", icon: "x", href: COMPANY.xUrl },
    { name: "GitHub", icon: "github", href: COMPANY.githubUrl },
  ],
} as const;
