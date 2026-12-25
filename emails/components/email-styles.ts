import { COMPANY } from "@/config/company";

/**
 * The look of every email, the same as the company's PDF documents: a white page, black text, and light sky blue only for
 * lines, boxes and buttons. Text is always dark on a light background and never lies on a picture, because many mail apps
 * remove background pictures or block all pictures.
 */
const SANS = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const BLACK = "#000000";

export const EMAIL = {
  siteUrl: COMPANY.websiteUrl,
  company: COMPANY.displayName,
  supportEmail: COMPANY.supportEmail,
  colors: {
    text: BLACK,
    page: "#FFFFFF",
    /** Lines that stand out, such as the rule below a heading. */
    sky: "#38BDF8",
    /** Boxes and buttons that stand out. */
    skyFill: "#BAE6FD",
    band: "#E8F6FE",
    box: "#F6FCFF",
    edge: "#9DDAF7",
    line: "#D9F0FC",
    successFill: "#E7F8EE",
    successEdge: "#8AD8AC",
    warningFill: "#FFF6DB",
    warningEdge: "#F0CB62",
    alertFill: "#FDECEA",
    alertEdge: "#F0A79F",
  },
  /** Every box has the same width and the same curved corners. */
  radius: "16px",
  font: SANS,
  titleFont: `Poppins, ${SANS}`,
  mono: "'Courier New', ui-monospace, Menlo, Consolas, monospace",
} as const;
