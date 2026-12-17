import { COMPANY } from "@/config/company";

/**
 * Dual-Template Design Tokens (Template A: IMG_7350 Coral & Cream | Template B: IMG_7351 Blush, Ivory & Espresso).
 * All assets hosted as lightweight HTTPS PNGs/JPEGs under /email-assets/ & /images/logos/email/.
 */
const CORAL = "#0A0A0C";
const ESPRESSO = "#3B251B";
const BLUSH_CANVAS = "#FFFFFF";
const IVORY = "#FAF7F3";
const INK = "#0A0A0C";
const SANS = "'Inter', 'DM Sans', -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Arial, sans-serif";
const SERIF = "'Playfair Display', 'Cormorant Garamond', Georgia, 'Times New Roman', serif";

export const EMAIL = {
  width: 600,
  logoUrl: `${COMPANY.websiteUrl}/email-assets/logos/lit-logo.png`,
  logicSiLogoUrl: `${COMPANY.websiteUrl}/email-assets/logos/logic-si-logo.png`,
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
    { name: "Campus Drivers", logo: "campus-drivers.png", href: `${COMPANY.websiteUrl}/products/campus-drivers` },
    { name: "Health Care", logo: "health-care.png", href: `${COMPANY.websiteUrl}/healthcare` },
  ],
  colors: {
    canvas: BLUSH_CANVAS,
    pageBg: "#FFFFFF",
    cardBg: "#FFFFFF",
    cream: IVORY,
    band: ESPRESSO,
    bandText: "#F5EDE4",
    bandMuted: "#F6DCE0",
    lavender: "#F2CBD1",
    lime: "#F8FAFC",
    coral: CORAL,
    cardBorder: "#E5E7EB",
    border: "#E5E7EB",
    surfaceMuted: "#F8FAFC",
    surfaceBorder: "#E5E7EB",
    divider: "#E5E7EB",

    inkPrimary: INK,
    text: INK,
    body: "#2E2E2E",
    muted: "#555555",
    faint: "#6B4E42",
    bullet: CORAL,
    heading: INK,

    orange: CORAL,
    orangeHero: CORAL,
    yellow: "#F8FAFC",
    softYellow: "#F8FAFC",
    blue: CORAL,
    sky: CORAL,
    purple: ESPRESSO,
    navy: ESPRESSO,
    charcoal: ESPRESSO,

    primary: CORAL,
    ctaBg: "#0A0A0C",
    ctaText: "#FFFFFF",
    ctaSecondaryBg: "#FFFFFF",
    ctaSecondaryText: INK,
    ctaSecondaryBorder: CORAL,

    link: ESPRESSO,
    linkAccent: CORAL,
    accent: CORAL,
    softBg: IVORY,
    tintBg: "#F8FAFC",

    successBg: "#E9F8EF",
    successText: "#13603A",
    successBorder: "#B9E8CB",
    warningBg: "#F8FAFC",
    warningText: "#1E293B",
    warningBorder: "#CBD5E1",
    alertBg: "#FFECE7",
    alertText: "#9E2A15",
    alertBorder: "#9E2A15",

    footerBg: "#F8FAFC",
    footerText: "#121826",
    footerHeading: "#121826",
    footerBorder: "#DFE7EF",
    footerLink: "#121826",
  },
  fontSerif: SERIF,
  fontSans: SANS,
  font: SANS,
  fontMono: "'Courier New', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
  socials: [
    { name: "LinkedIn", icon: "linkedin", href: COMPANY.linkedinUrl },
    { name: "Instagram", icon: "instagram", href: COMPANY.instagramUrl },
    { name: "X", icon: "x", href: COMPANY.xUrl },
  ],
} as const;
