import { COMPANY } from "@/config/company";

/**
 * Dual-Template Design Tokens (Template A: IMG_7350 Coral & Cream | Template B: IMG_7351 Blush, Ivory & Espresso).
 * All assets hosted as lightweight HTTPS PNGs/JPEGs under /email-assets/ & /images/logos/email/.
 */
const CORAL = "#E26045";
const ESPRESSO = "#3B251B";
const BLUSH_CANVAS = "#F5D5D9";
const IVORY = "#FAF7F3";
const INK = "#1A1A1A";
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
    lime: "#FEF1A8",
    coral: CORAL,
    cardBorder: "#D8C7C9",
    border: "#D8C7C9",
    surfaceMuted: "#FEF1A8",
    surfaceBorder: "#E26045",
    divider: "#D8C7C9",

    inkPrimary: INK,
    text: INK,
    body: "#2E2E2E",
    muted: "#555555",
    faint: "#6B4E42",
    bullet: CORAL,
    heading: INK,

    orange: CORAL,
    orangeHero: CORAL,
    yellow: "#FEF1A8",
    softYellow: "#FEF1A8",
    blue: CORAL,
    sky: CORAL,
    purple: ESPRESSO,
    navy: ESPRESSO,
    charcoal: ESPRESSO,

    primary: CORAL,
    ctaBg: "#1A1A1A",
    ctaText: "#FFFFFF",
    ctaSecondaryBg: "#FFFFFF",
    ctaSecondaryText: INK,
    ctaSecondaryBorder: CORAL,

    link: ESPRESSO,
    linkAccent: CORAL,
    accent: CORAL,
    softBg: IVORY,
    tintBg: "#FEF1A8",

    successBg: "#E9F8EF",
    successText: "#13603A",
    successBorder: "#B9E8CB",
    warningBg: "#FEF1A8",
    warningText: "#5C3D00",
    warningBorder: "#E26045",
    alertBg: "#FFECE7",
    alertText: "#9E2A15",
    alertBorder: "#E26045",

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
