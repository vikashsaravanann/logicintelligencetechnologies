import { COMPANY } from "@/config/company";
import type { EmailDesign } from "./email-design";

/** The designs of LIT Template Two, Three and Four, used by all company emails since 27 December 2026. */
export type EmailLook = "two" | "three" | "four";

/** Which kind of email gets which design. */
export const LOOK_OF: Record<EmailDesign, EmailLook> = {
  welcome: "two", onboarding: "two", workspace: "two", campaign: "two",
  payment: "three", documents: "three", milestone: "three", maintenance: "three",
  verification: "four", security: "four", notification: "four", support: "four", transactional: "four",
};

/**
 * Placeholders. The parts of an email do not know in which design they stand, so
 * they use these values; `applyLook` puts in the real ones when the HTML is finished.
 */
export const TOKEN = {
  paper: "#FFFDFC", text: "#1A1B1C", strong: "#1A1B1D", accent: "#1A1B1E", button: "#1A1B1F", buttonText: "#FFFFFE",
  box: "#F1F2F3", band: "#F1F2F4", line: "#D1D2D3", step: "#D1D2D4", footText: "#3A3B3C", footStrong: "#3A3B3D",
  font: "LitText", titleFont: "LitTitle", buttonRadius: "11.11px",
} as const;

type Palette = Record<keyof typeof TOKEN, string> & { ground: string };
const SERIF = "'LIT Instrument','Instrument Serif',Georgia,'Times New Roman',serif";
export const LOOKS: Record<EmailLook, Palette> = {
  two: {
    ground: "#FFCFED", paper: "#FFFDF6", text: "#1C1A1E", strong: "#641A33", accent: "#F86E4A", button: "#D4EC70", buttonText: "#1C1A1E",
    box: "#FFE9F6", band: "#E6EEFB", line: "#F2CFE3", step: "#FFCFED", footText: "#5B2435", footStrong: "#641A33",
    font: "'LIT DM Sans','DM Sans','Helvetica Neue',Helvetica,Arial,sans-serif", titleFont: "'LIT Newsreader',Newsreader,Georgia,'Times New Roman',serif", buttonRadius: "10px",
  },
  three: {
    ground: "#B1C9E1", paper: "#FCF9F0", text: "#3C1417", strong: "#4B1219", accent: "#4B1219", button: "#4B1219", buttonText: "#FFFFFF",
    box: "#F4ECDD", band: "#E1EBF5", line: "#E0D2BE", step: "#C9DAEA", footText: "#5E4245", footStrong: "#4B1219",
    font: "'LIT Poppins',Poppins,'Segoe UI',Helvetica,Arial,sans-serif", titleFont: SERIF, buttonRadius: "10px",
  },
  four: {
    ground: "#816655", paper: "#FAF7F0", text: "#4A3223", strong: "#502D1A", accent: "#502D1A", button: "#502D1A", buttonText: "#FFFFFF",
    box: "#F3EADF", band: "#E1ECFB", line: "#E3D7C9", step: "#CCE1FC", footText: "#5F4838", footStrong: "#502D1A",
    font: "'Helvetica Neue',Helvetica,Arial,sans-serif", titleFont: SERIF, buttonRadius: "30px",
  },
};

const FACES: Record<EmailLook, [string, string, string][]> = {
  two: [["LIT DM Sans", "dm-sans", "300 700"], ["LIT Newsreader", "newsreader", "300"]],
  three: [["LIT Poppins", "poppins-400", "400"], ["LIT Poppins", "poppins-600", "600"], ["LIT Instrument", "instrument-serif", "400"]],
  four: [["LIT Instrument", "instrument-serif", "400"]],
};
export const fontFaces = (look: EmailLook) =>
  FACES[look].map(([name, file, weight]) => `@font-face{font-family:'${name}';src:url('${COMPANY.websiteUrl}/email-assets/fonts/${file}.woff2') format('woff2');font-weight:${weight};font-style:normal;font-display:swap}`).join("");

const KEYS = Object.keys(TOKEN) as (keyof typeof TOKEN)[];
/** Puts the colours and fonts of the design into a finished email. HTML without a design stays as it is. */
export function applyLook(html: string): string {
  const look = /data-look="(two|three|four)"/.exec(html)?.[1] as EmailLook | undefined;
  if (!look) return html;
  return html.replace(/ (?:style|bgcolor)="[^"]*"/g, (attribute) => KEYS.reduce((text, key) => text.replaceAll(TOKEN[key], LOOKS[look][key]), attribute));
}
