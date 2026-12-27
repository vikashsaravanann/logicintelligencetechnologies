import { COMPANY } from "@/config/company";
import { TOKEN } from "./email-looks";

/**
 * The values that all parts of an email share. Colours and fonts are
 * placeholders: `finishEmail` puts in those of the design in which the email is
 * sent (LIT Template Two, Three or Four). No box has an outline.
 */
export const EMAIL = {
  siteUrl: COMPANY.websiteUrl,
  company: COMPANY.displayName,
  supportEmail: COMPANY.supportEmail,
  colors: {
    text: TOKEN.text,
    /** Titles and headings. */
    strong: TOKEN.strong,
    page: TOKEN.paper,
    /** The short line below a heading. */
    accent: TOKEN.accent,
    button: TOKEN.button,
    buttonText: TOKEN.buttonText,
    /** Boxes, notices, lines between rows, round numbers. */
    box: TOKEN.box,
    band: TOKEN.band,
    line: TOKEN.line,
    step: TOKEN.step,
    successFill: "#DDF3E4",
    warningFill: "#FFEFC2",
    alertFill: "#FBDDD9",
    footText: TOKEN.footText,
    footStrong: TOKEN.footStrong,
  },
  /** Every box has the same curved corners. */
  radius: "16px",
  font: TOKEN.font,
  titleFont: TOKEN.titleFont,
  mono: "'Courier New', ui-monospace, Menlo, Consolas, monospace",
} as const;
