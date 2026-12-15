import { COMPANY } from "@/config/company";

/**
 * Logic Intelligence Technologies email design system ("Bright Editorial").
 * Deep indigo canvas, white logo header, warm cream content sections,
 * royal-blue bands with white text, coral round bullets and highlights,
 * and rounded pill buttons. Poppins (with safe fallbacks) everywhere.
 * Built with tables + inline styles so Gmail, Outlook, Zoho, Apple Mail
 * and Yahoo render it the same; 560 px wide, full-width on phones.
 */
const BLUE = "#3A2BDF";
const INK = "#16134A";
const CREAM = "#FDF3EC";
const CORAL = "#FF7B57";

export const EMAIL = {
  width: 560,
  logoUrl: `${COMPANY.websiteUrl}/images/logos/email/lit.png`,
  assetUrl: `${COMPANY.websiteUrl}/images/logos/email`,
  siteUrl: COMPANY.websiteUrl,
  company: COMPANY.displayName,
  companyFull: COMPANY.displayName.toUpperCase(),
  msmeRegistration: COMPANY.registration.msmeUdyamNumber,
  registeredAddress: COMPANY.address,
  supportEmail: COMPANY.supportEmail,
  products: [
    { name: "Logic Voice", logo: "logic-voice.png", href: `${COMPANY.websiteUrl}/logicvoice` },
    { name: "Groundline", logo: "groundline.png", href: `${COMPANY.websiteUrl}/groundline` },
    { name: "Campus Drivers", logo: "campus-drivers.png", href: `${COMPANY.websiteUrl}/products` },
    { name: "Health Care", logo: "health-care.png", href: `${COMPANY.websiteUrl}/products` },
  ],
  colors: {
    canvas: "#1E1B72",
    pageBg: "#1E1B72",
    cardBg: "#FFFFFF",
    cream: CREAM,
    band: BLUE,
    bandText: "#FFFFFF",
    bandMuted: "#D9D5FF",
    lavender: "#C9C2FA",
    lime: "#DDF15B",
    coral: CORAL,
    cardBorder: "#F1E1D6",
    border: "#EADBCF",
    surfaceMuted: "#FFFFFF",
    surfaceBorder: "#F1E1D6",
    divider: "#EFDDD0",

    inkPrimary: INK,
    text: INK,
    body: "#2E2B5C",
    muted: "#5E5A86",
    faint: "#7A7699",

    orange: CORAL,
    orangeHero: CORAL,
    yellow: "#F59E0B",
    softYellow: "#FFE7DE",
    blue: BLUE,
    sky: BLUE,
    purple: BLUE,
    navy: INK,
    charcoal: INK,

    primary: BLUE,
    ctaBg: BLUE,
    ctaText: "#FFFFFF",
    ctaSecondaryBg: "#FFFFFF",
    ctaSecondaryText: BLUE,
    ctaSecondaryBorder: BLUE,

    link: BLUE,
    linkAccent: BLUE,
    accent: BLUE,
    softBg: CREAM,
    tintBg: CREAM,

    successBg: "#E9F8EF",
    successText: "#13603A",
    successBorder: "#B9E8CB",
    warningBg: "#FFF4E2",
    warningText: "#8A4B00",
    warningBorder: "#FFD9A3",
    alertBg: "#FFECE7",
    alertText: "#A12B12",
    alertBorder: "#FFC2B3",

    footerBg: BLUE,
    footerText: "#E4E1FF",
    footerHeading: "#FFFFFF",
    footerBorder: "#5A4DF0",
    footerLink: "#FFFFFF",
  },
  fontSerif: "Poppins, 'Helvetica Neue', Helvetica, Arial, sans-serif",
  fontSans: "Poppins, 'Helvetica Neue', Helvetica, Arial, sans-serif",
  font: "Poppins, 'Helvetica Neue', Helvetica, Arial, sans-serif",
  fontMono: "'Courier New', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  socials: [
    { name: "LinkedIn", icon: "linkedin", href: COMPANY.linkedinUrl },
    { name: "Instagram", icon: "instagram", href: COMPANY.instagramUrl },
    { name: "X", icon: "x", href: COMPANY.xUrl },
  ],
} as const;
