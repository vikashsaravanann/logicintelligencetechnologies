import { COMPANY } from "@/config/company";

/**
 * Logic Intelligence Technologies email design system ("Sky Editorial").
 * Light-sky canvas, centred logo with the company name in capitals, warm
 * cream content sections, sky-blue bands and buttons, black round bullets,
 * and a light-blue footer with the product family strip. Calibri everywhere.
 * Built with tables + inline styles so Gmail, Outlook, Zoho, Apple Mail
 * and Yahoo render it the same; 560 px wide, full-width on phones.
 * No ink / dark blue anywhere: text is near-black (#111827), accents are sky.
 */
const SKY = "#0EA5E9";
const SKY_DEEP = "#0284C7";
const LIGHT = "#E0F2FE";
const BORDER = "#BAE6FD";
const TEXT = "#111827";
const CREAM = "#FDF3EC";
const BLACK = "#000000";
const FONT = "Calibri, Candara, 'Segoe UI', Arial, sans-serif";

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
    canvas: LIGHT,
    pageBg: LIGHT,
    cardBg: "#FFFFFF",
    cream: CREAM,
    band: SKY,
    bandText: "#FFFFFF",
    bandMuted: "#F0F9FF",
    lavender: BORDER,
    lime: "#DDF15B",
    coral: BLACK,
    cardBorder: BORDER,
    border: "#EADBCF",
    surfaceMuted: "#FFFFFF",
    surfaceBorder: "#F1E1D6",
    divider: "#EFDDD0",

    inkPrimary: TEXT,
    text: TEXT,
    body: "#1F2937",
    muted: "#4B5563",
    faint: "#6B7280",
    bullet: BLACK,
    heading: SKY_DEEP,

    orange: SKY,
    orangeHero: SKY,
    yellow: "#F59E0B",
    softYellow: "#FFE7DE",
    blue: SKY,
    sky: SKY,
    purple: SKY,
    navy: TEXT,
    charcoal: TEXT,

    primary: SKY,
    ctaBg: SKY,
    ctaText: "#FFFFFF",
    ctaSecondaryBg: "#FFFFFF",
    ctaSecondaryText: SKY_DEEP,
    ctaSecondaryBorder: SKY,

    link: SKY_DEEP,
    linkAccent: SKY_DEEP,
    accent: SKY,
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

    footerBg: LIGHT,
    footerText: "#1F2937",
    footerHeading: TEXT,
    footerBorder: BORDER,
    footerLink: SKY_DEEP,
  },
  fontSerif: FONT,
  fontSans: FONT,
  font: FONT,
  fontMono: "'Courier New', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  socials: [
    { name: "LinkedIn", icon: "linkedin", href: COMPANY.linkedinUrl },
    { name: "Instagram", icon: "instagram", href: COMPANY.instagramUrl },
    { name: "X", icon: "x", href: COMPANY.xUrl },
  ],
} as const;
