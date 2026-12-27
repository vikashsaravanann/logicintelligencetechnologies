import "server-only";
import { degrees, type Color, type PDFFont } from "pdf-lib";
import { COMPANY } from "@/config/company";
import { LOGIC_MODELS } from "@/config/logic-models";
import { table } from "@/lib/pdf/branded/blocks";
import { BLACK, BOX, builtinLogo, CW, EDGE, EDGE_STRONG, H, L, R, ROW_LINE, SKY, WHITE, type Style } from "@/lib/pdf/branded/document";
import { hex, wrap } from "@/lib/pdf/branded/kit";
import { Booklet, evenLines } from "./booklet";

/**
 * How the company shows itself. The values are those of the live website (src/app/styles), of the emails
 * (emails/components/email-styles.ts) and of the PDF documents (src/lib/pdf/branded/document.ts). When one of them
 * changes, change it here too.
 */

const VERSION = "2.0";
const GOOD = hex("#16794B");
const BAD = hex("#B42339");

interface Swatch {
  name: string;
  hex: string;
  use: string;
}

const MAIN: Swatch[] = [
  { name: "Deep Navy", hex: "#0B2545", use: "Main buttons, dark areas, titles" },
  { name: "Ink", hex: "#121826", use: "Headings and the dark buttons" },
  { name: "Royal Blue", hex: "#1565C0", use: "Links, active menu, small labels" },
  { name: "Teal", hex: "#1FA9A2", use: "Second accent, icons, lines" },
  { name: "Bright Turquoise", hex: "#45D9D2", use: "Highlights, charts, dark areas" },
  { name: "White", hex: "#FFFFFF", use: "The background of every page" },
];
const NEUTRAL: Swatch[] = [
  { name: "Slate", hex: "#334155", use: "Menu, second text" },
  { name: "Muted", hex: "#52677C", use: "Descriptions" },
  { name: "Line", hex: "#DFE7EF", use: "Borders, dividers" },
  { name: "Cloud", hex: "#F8FAFC", use: "Quiet areas, footer" },
];
const TINTS: Swatch[] = [
  { name: "Light Blue", hex: "#E7F3FF", use: "Information" },
  { name: "Light Purple", hex: "#F1ECFF", use: "AI functions" },
  { name: "Light Gold", hex: "#FFF4D9", use: "Attention" },
  { name: "Light Pink", hex: "#FCEAF3", use: "People, community" },
];
const PAPER: Swatch[] = [
  { name: "Sky", hex: "#38BDF8", use: "Lines below headings" },
  { name: "Sky Fill", hex: "#BAE6FD", use: "Table heads, buttons" },
  { name: "Band", hex: "#E8F6FE", use: "Boxes, notices" },
  { name: "Black", hex: "#000000", use: "All text" },
];
/** The main colours of the three email designs (emails/components/email-looks.ts). */
const MAIL: Swatch[] = [
  { name: "Pink", hex: "#FFCFED", use: "Design Two" },
  { name: "Lime", hex: "#D4EC70", use: "Design Two" },
  { name: "Wine", hex: "#641A33", use: "Design Two" },
  { name: "Air", hex: "#B1C9E1", use: "Design Three" },
  { name: "Plum", hex: "#4B1219", use: "Design Three" },
  { name: "Clay", hex: "#816655", use: "Design Four" },
  { name: "Cloud", hex: "#CCE1FC", use: "Design Four" },
  { name: "Brown", hex: "#502D1A", use: "Design Four" },
];
const ACCENT: Swatch[] = [
  { name: "Azure Blue", hex: "#0B94DE", use: "Icons and lines" },
  { name: "Bright Turquoise", hex: "#45D9D2", use: "Chapter lines" },
  { name: "Wisteria", hex: "#A17ED7", use: "Chapter lines" },
  { name: "Night Navy", hex: "#0D1B3E", use: "Chapter lines" },
];

const channels = (value: string) => [1, 3, 5].map((i) => parseInt(value.slice(i, i + 2), 16));

/** The CMYK values that follow from the RGB values, without a colour profile. */
function cmyk(value: string): string {
  const rgb = channels(value).map((v) => v / 255);
  const k = 1 - Math.max(...rgb);
  return [...rgb.map((v) => (k === 1 ? 0 : (1 - v - k) / (1 - k))), k].map((v) => Math.round(v * 100)).join(" ");
}

/** The contrast of two colours as WCAG 2 defines it, from 1 to 21. */
export function contrast(a: string, b: string): number {
  const light = (value: string) => {
    const [red, green, blue] = channels(value).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };
  const [low, high] = [light(a), light(b)].sort((x, y) => x - y);
  return (high + 0.05) / (low + 0.05);
}

export async function brandBookPdf(today: Date): Promise<Buffer> {
  const p = await Booklet.create(["Logic Super Intelligence", "Logic Voice", "Groundline", "Health Care", "Campus Drivers"]);
  const { r } = p;
  const [lora, poppins, poppinsSemi, poppinsExtra, mono] = await Promise.all((["Lora-Medium", "Poppins-Regular", "Poppins-SemiBold", "Poppins-ExtraBold", "JetBrainsMono-Medium"] as const).map((name) => p.font(name)));
  const logo = await p.picture("logo-lit.png");
  const small = (size = 7.4, font: PDFFont = r.f.regular): Style => ({ font, size, color: BLACK });

  // ---- Drawing parts of this document. Every picture stands in a curved frame with equal, centred columns, like the cover.
  const cell = (columns: number) => ({ w: CW / columns, x: (i: number) => L + (CW / columns) * (i % columns), mid: (i: number) => L + (CW / columns) * ((i % columns) + 0.5) });
  const name = (text: string, x: number, y: number, size = 8.6) => r.centred(text, x, y, { font: r.f.bold, size, color: BLACK });
  const note = (text: string, x: number, y: number, size = 7.6) => r.centred(text, x, y, small(size));
  /** A colour that fills its column, with all values centred below it. */
  const swatches = (title: string, list: readonly Swatch[], columns: number, colour: number) => {
    const { w, x, mid } = cell(columns);
    const wide = columns === 3;
    const h = colour + (wide ? 74 : 62);
    const rows = Math.ceil(list.length / columns);
    p.frame(title, h * rows, (top) => {
      list.forEach((s, i) => {
        const y = top + Math.floor(i / columns) * h;
        r.c.rect(x(i), y, w, colour, { fill: hex(s.hex) });
        r.c.rect(x(i), y + colour, w, 0.75, { fill: EDGE });
        name(s.name, mid(i), y + colour + 16, 9);
        note(s.use, mid(i), y + colour + 28, wide ? 7.6 : 7.2);
        r.centred(s.hex, mid(i), y + colour + 42, small(7.8, mono));
        note(`RGB ${channels(s.hex).join(" ")}`, mid(i), y + colour + 53.5, 6.9);
        if (wide) note(`CMYK ${cmyk(s.hex)}`, mid(i), y + colour + 64.5, 6.9);
      });
      p.grid(top, h * rows, columns, rows);
    });
  };
  const pill = (x: number, y: number, w: number, h: number, label: string, o: { fill?: Color; stroke?: Color; text: Color; radius: number; font?: PDFFont; size?: number }) => {
    r.box(x, y, w, h, { fill: o.fill, stroke: o.stroke, radius: o.radius });
    const size = o.size ?? 8.6;
    r.centred(label, x + w / 2, y + h / 2 + size * 0.36, { font: o.font ?? poppinsSemi, size, color: o.text });
  };
  const verdict = (good: boolean, x: number, y: number) => p.icon(good ? "check" : "cross", x, y, 9, good ? GOOD : BAD);
  /** Two lists beside each other in one frame: what to do and what to avoid. */
  const doAndAvoid = (title: string, left: readonly string[], right: readonly string[]) => {
    const { w, x, mid } = cell(2);
    const lines = [left, right].map((items) => items.map((item) => wrap(item, r.f.regular, 8.5, w - 50)));
    const heights = left.map((_, i) => Math.max(lines[0][i].length, lines[1][i].length) * 12.2 + 9);
    p.frame(title, 28 + heights.reduce((sum, h) => sum + h, 0) + 6, (top) => {
      ["DO THIS", "AVOID THIS"].forEach((head, side) => r.centred(head, mid(side), top + 17, { font: r.f.brandSemi, size: 7.2, color: BLACK, spacing: 1.2 }));
      r.c.rect(L, top + 26, CW, 0.75, { fill: EDGE });
      let y = top + 30;
      heights.forEach((h, i) => {
        lines.forEach((column, side) => {
          verdict(side === 0, x(side) + 20, y + 9);
          column[i].forEach((line, n) => r.text(line, x(side) + 34, y + 12 + n * 12.2, small(8.5)));
        });
        y += h;
      });
      p.grid(top, 28 + heights.reduce((sum, h) => sum + h, 0) + 6, 2);
    });
  };

  // ---- Cover
  await p.cover({
    label: "BRAND BOOK",
    intro: "How Logic Intelligence Technologies looks, speaks and writes. For everybody who makes a page, a document, a post or a product for the company.",
    factsTitle: "THE BRAND AT A GLANCE",
    facts: [
      { icon: "calendar", label: "FOUNDED", value: "7 May 2026" },
      { icon: "person", label: "FOUNDER & CEO", value: COMPANY.founder.name },
      { icon: "pin", label: "LOCATION", value: "Coimbatore, Tamil Nadu, India" },
      { icon: "palette", label: "DESIGN", value: "White, calm and precise" },
      { icon: "type", label: "FONTS OF THE WEBSITE", value: "Poppins, Lora, JetBrains Mono" },
      { icon: "badge", label: "VERSION OF THIS BOOK", value: VERSION },
    ],
    partTitle: "THE MAIN COLOURS",
    partHeight: 92,
    part: (top) => MAIN.forEach((s, i) => {
      const x = L + (CW / 6) * (i + 0.5);
      r.c.page.drawCircle({ x, y: H - top - 33, size: 19, color: hex(s.hex), borderColor: EDGE_STRONG, borderWidth: 0.75 });
      r.centred(s.name, x, top + 67, { font: r.f.bold, size: 7.8, color: BLACK });
      r.centred(s.hex, x, top + 79, small(7, mono));
    }),
    today,
  });

  // ---- 1
  p.chapter("The brand", "What the company stands for, in a few sentences: the story, the mission, the character of the brand and the promise behind every page and every document. Read this first, because all other rules follow from it.", `${COMPANY.legalName} makes software and artificial intelligence that people can understand and trust. Everything we publish shows this: a white page, clear words, true facts and nothing that distracts.`);
  p.heading("Our story");
  p.paragraph(`${COMPANY.founder.name} founded the company on 7 May 2026 in Coimbatore, Tamil Nadu. The idea: a business here should receive the same quality of engineering as a company in any large technology city, with published prices, a written scope and a direct line to the people who build.`);
  p.heading("Our mission");
  p.paragraph("We want technology to make important work clearer and easier. A business should be able to use modern software and artificial intelligence safely, without hidden costs and without becoming dependent on us.");
  p.group("Our character", [
    ["Precise", "We name numbers, dates and limits. We write what a system does, not how revolutionary it is."],
    ["Calm", "White space, few colours and short sentences. A page has one main message and one main button."],
    ["Honest", "We say what is finished and what is still in development. We never show invented customers, numbers or certificates."],
    ["Human", "We speak to a person, not to a market. The founder writes code and talks to clients himself."],
    ["Practical", "Every example comes from real work: a booking, an invoice, a question at night on WhatsApp."],
  ]);
  p.list("Our promise in every medium", [
    "A reader understands the first sentence without knowledge of technology",
    "A price, a date or a claim can be checked",
    "The same name, the same logo and the same colours appear everywhere",
    "Everything works on a phone, in a printout and for people who see or hear less",
  ]);

  // ---- 2
  p.chapter("Names and slogans", "The exact spelling of the company, the products and the models, the two slogans, ready texts in three lengths that you can copy, the form of numbers and dates, and the email signature.", "A name is written in exactly one way. This helps people and search engines to recognise the company.");
  p.heading("The names");
  table(r, [{ title: "Write", width: 30, bold: true }, { title: "What it is", width: 38 }, { title: "Do not write", width: 32 }], [
    ["Logic Intelligence Technologies", "The company. The short form LIT may be used after the full name.", "Logic Intelligence; Logic Intelligence Technology; a company form such as Limited"],
    ["Logic Super Intelligence", "The AI workspace and the developer platform", "Logic AI; LIT GPT"],
    [LOGIC_MODELS.map((m) => m.label).join(", "), "The five models of Logic Super Intelligence", "A model name without its number"],
    ["Logic Voice", "The voice assistant", "LogicVoice; Logic Voice AI"],
    ["Groundline", "The voice-and-vision product", "Ground Line; LIT Groundline"],
    ["Health Care", "The Smart Hospital Platform", "Healthcare as a product name; LIT in front of the name"],
    ["Campus Drivers", "The platform for students and colleges", "CampusDrivers; Campus Driver"],
  ], 8);
  p.group("The founder", [
    ["Name", `${COMPANY.founder.name}, always with first and last name`],
    ["Title", "Founder & CEO on the website, in emails and in posts. President, Founder & Chief Executive Officer in legal documents."],
  ]);
  p.group("The slogans", [
    ["Main slogan", COMPANY.tagline, "For the start page, covers, presentations and profiles. Always with the full stop."],
    ["Closing line", "Logic. Intelligence. Scale.", "At the end: footers, last slides, the end of a video."],
  ]);
  p.group("Texts to copy", [
    ["One line", "AI and software company in Coimbatore, India."],
    ["Short", "AI and software company in Coimbatore, India. We build websites, web and mobile apps, AI assistants and automation, with published prices and a written scope."],
    ["Long", `${COMPANY.legalName} is a founder-led studio for artificial intelligence and full-stack software in Coimbatore, Tamil Nadu, India. We design, build and look after websites, web applications, AI agents and automation for businesses, and we develop our own products. We work online with clients everywhere.`],
  ]);
  p.group("Numbers, dates and addresses", [
    ["Money", "₹29,999 and ₹1,49,999, with the rupee sign in front and Indian grouping of the digits. Amounts in invoices have two decimals."],
    ["Dates and times", "26 December 2026 and 10:00 to 19:00 (Indian time). The month is written as a word, so that nobody mixes up day and month."],
    ["Phone", `${COMPANY.phone}, with the country code and two groups of five digits`],
    ["Website", "www.logicintelligencetechnologies.in, in small letters and without https://"],
    ["Address", COMPANY.address],
  ]);
  p.frame("Email signature", 104, (top) => {
    r.c.image(logo, L + 92, top + 20, 64, 64);
    r.c.rect(L + 174, top + 20, 1.5, 64, { fill: SKY });
    r.text(COMPANY.founder.name, L + 192, top + 32, { font: r.f.title, size: 11, color: BLACK });
    r.text(`Founder & CEO, ${COMPANY.legalName}`, L + 192, top + 47, small(8.6));
    r.text(`${COMPANY.phone}   |   ${COMPANY.emails.vikash}`, L + 192, top + 64, small(8.2));
    r.text("www.logicintelligencetechnologies.in", L + 192, top + 78, small(8.2));
  });
  p.paragraph("Name, title, phone, email and website, in this order. No quotation, no picture and no second logo below it.");

  // ---- 3
  p.chapter("The logo", "The round logo with the brain of circuits, its clear space and smallest size, the right backgrounds, the logos of the products, and six mistakes that must not happen, each shown as a picture.", "The logo shows a brain made of circuits, with the name below it, in a white circle. It is the only logo of the company.");
  {
    const h = 214;
    const rules: [string, string][] = [
      ["Clear space", "One fifth of the width of the logo stays free on every side. No text and no line enters this space."],
      ["Smallest size", "48 px on a screen and 15 mm in print. Smaller only in a menu bar, a footer or as the icon of a browser tab."],
      ["Files", "PNG with a transparent background, at least twice the size at which it is shown. For print, 2,000 px."],
      ["Position", "At the top left of a page or in the middle of a cover, never at the bottom right."],
      ["With a partner", "Both logos have the same height and stand on one line, the logo of the company first."],
    ];
    p.frame("Clear space and size", h, (top) => {
      const { w, x, mid } = cell(2);
      const cx = mid(0);
      const cy = top + h / 2;
      const size = 134;
      const space = size / 5;
      const guide = { color: hex("#0B94DE"), thickness: 0.6, dashArray: [3, 3] };
      r.box(L, top, w, h, { fill: BOX, radius: 12 });
      r.c.rect(L, top, w, 12, { fill: BOX });
      r.c.rect(L + w - 12, top, 12, h, { fill: BOX });
      for (const d of [size / 2, size / 2 + space]) {
        for (const s of [-1, 1]) {
          r.c.page.drawLine({ start: { x: cx + s * d, y: H - top - 10 }, end: { x: cx + s * d, y: H - top - h + 10 }, ...guide });
          r.c.page.drawLine({ start: { x: cx - 112, y: H - cy - s * d }, end: { x: cx + 112, y: H - cy - s * d }, ...guide });
        }
      }
      r.c.image(logo, cx - size / 2, cy - size / 2, size, size);
      for (const s of [-1, 1]) r.centred("1/5", cx + s * (size / 2 + space / 2), cy + 3, small(7, r.f.semi));
      const texts = rules.map(([, body]) => wrap(body, r.f.regular, 8, w - 36));
      const total = texts.reduce((sum, lines) => sum + 12 + lines.length * 11, 0);
      const gap = (h - 24 - total) / (rules.length - 1);
      let y = top + 12;
      rules.forEach(([title], i) => {
        r.text(title, x(1) + 18, y + 8.4, { font: r.f.bold, size: 8.6, color: BLACK });
        texts[i].forEach((line, n) => r.text(line, x(1) + 18, y + 20 + n * 11, small(8)));
        y += 12 + texts[i].length * 11 + gap;
      });
      p.grid(top, h, 2);
    });
  }
  p.frame("Backgrounds", 132, (top) => {
    const { w, x, mid } = cell(4);
    const list: [string, string, string][] = [["White", "#FFFFFF", "The first choice"], ["Cloud", "#F8FAFC", "For quiet areas"], ["Light Blue", "#E7F3FF", "For information"], ["Deep Navy", "#0B2545", "In its white circle"]];
    list.forEach(([title, colour, use], i) => {
      r.c.rect(x(i), top, w, 94, { fill: hex(colour) });
      r.c.image(logo, mid(i) - 35, top + 12, 70, 70);
      name(title, mid(i), top + 109);
      note(use, mid(i), top + 121);
    });
    r.c.rect(L, top + 94, CW, 0.75, { fill: EDGE });
    p.grid(top, 132, 4);
  });
  {
    const partner = await builtinLogo(r.doc, "csc");
    p.frame("Together with a partner", 92, (top) => {
      r.logo(r.lit, L + 62, top + 18, 56);
      r.c.rect(L + 135, top + 24, 0.75, 44, { fill: EDGE_STRONG });
      r.logo(partner, L + 153, top + 18, 56);
      r.text("Coimbatore Startup Community", L + 232, top + 36, { font: r.f.bold, size: 9.4, color: BLACK });
      r.text("Official Technology Partner:", L + 232, top + 51, small(8.4));
      r.text("Logic Intelligence Technologies (LIT)", L + 232, top + 63, small(8.4));
    });
    p.paragraph("The credit line of a partner is used word for word as in the agreement.");
  }
  p.frame("Never do this", 212, (top) => {
    const { w, x, mid } = cell(3);
    const h = 106;
    ["Stretch it", "Turn it", "Make it pale", "Change its colours", "Write into its space", "Put it on a busy picture"].forEach((title, i) => {
      const y = top + Math.floor(i / 3) * h;
      const cx = mid(i);
      const cy = y + 43;
      const image = { x: cx - 31, y: H - cy - 31, width: 62, height: 62 };
      if (i === 5) for (let k = 0; k < 10; k += 1) r.c.rect(x(i) + 15 + k * ((w - 30) / 10), y + 10, (w - 30) / 10, 66, { fill: hex(["#D977A5", "#C49535", "#45D9D2", "#8B72CF", "#0B2545"][k % 5]) });
      if (i === 0) r.c.page.drawImage(logo, { ...image, x: cx - 62, width: 124 });
      else if (i === 1) r.c.page.drawImage(logo, { ...image, x: cx - 31 * (Math.cos(Math.PI / 10) - Math.sin(Math.PI / 10)), y: H - cy - 31 * (Math.cos(Math.PI / 10) + Math.sin(Math.PI / 10)), rotate: degrees(18) });
      else if (i === 2) r.c.page.drawImage(logo, { ...image, opacity: 0.28 });
      else r.c.page.drawImage(logo, image);
      if (i === 3) r.c.page.drawCircle({ x: cx, y: H - cy, size: 31, color: hex("#E5398A"), opacity: 0.45 });
      if (i === 4) { r.centred("Best software", cx - 32, cy - 10, { font: r.f.bold, size: 9, color: BLACK }); r.centred("in town!", cx + 36, cy + 22, { font: r.f.bold, size: 9, color: BLACK }); }
      const width = r.f.bold.widthOfTextAtSize(title, 8.4);
      verdict(false, cx - width / 2 - 5, y + 89.6);
      name(title, cx + 5, y + 92.6, 8.4);
    });
    p.grid(top, 212, 3, 2);
  });
  {
    const list = [["Logic Super Intelligence", "logo-logic-voice.png", 1], ["Logic Voice", "logo-logic-voice.png", 1], ["Groundline", "logo-groundline.png", 1], ["Health Care", "logo-health-care.png", 1], ["Campus Drivers", "logo-campus-drivers.png", 2.62]] as const;
    const images = await Promise.all(list.map(([, file]) => p.picture(file)));
    p.frame("The logos of the products", 92, (top) => {
      const { mid } = cell(5);
      list.forEach(([title, , ratio], i) => {
        const width = ratio > 1 ? 74 : 48;
        r.c.image(images[i], mid(i) - width / 2, top + 38 - width / ratio / 2, width, width / ratio);
        name(title, mid(i), top + 79, title.length > 18 ? 7.2 : 7.8);
      });
      p.grid(top, 92, 5);
    });
    p.paragraph(`A product logo stands next to the name of its product. In a footer or a legal text the line "a product of ${COMPANY.legalName}" is added.`);
  }
  p.group("Where the logo stands", [
    ["Website", "At the left of the menu bar, and in the white card of the footer with name, place and Udyam number"],
    ["PDF documents", "At the top left of every page, in the middle of the footer, and large on a cover"],
    ["Emails", "At the top left, with the name of the company beside it on one line"],
    ["Social profiles", "As the profile picture. The round logo fills the circle, without a coloured background."],
    ["Apps and browser", "The complete round logo on white, as a PNG of 180 to 512 px"],
    ["Print in one colour", "Only in black or in navy, and only after the approval of the founder"],
  ]);

  // ---- 4
  p.chapter("Colours", "All colours of the website, the documents and the emails with their HEX, RGB and CMYK values, how much of each colour a page needs, and which pairs are easy to read.", "White is the most important colour. Navy and ink carry the content, blue shows what can be clicked, and the other colours are used in small amounts.");
  swatches("Main colours", MAIN, 3, 46);
  swatches("Quiet colours for text, lines and areas", NEUTRAL, 4, 34);
  p.frame("How much of each colour", 50, (top) => {
    const parts: [number, string, string][] = [[0.7, "#FFFFFF", "70% white"], [0.15, "#0B2545", "15% navy and ink"], [0.1, "#1565C0", "10% blue"], [0.05, "#45D9D2", "5%"]];
    const width = CW - 32;
    let x = L + 16;
    for (const [share, colour, label] of parts) {
      r.c.rect(x, top + 13, width * share, 24, { fill: hex(colour) });
      r.centred(label, x + (width * share) / 2, top + 28, { font: r.f.semi, size: share < 0.2 ? 6.8 : 8, color: ["#FFFFFF", "#45D9D2"].includes(colour) ? BLACK : WHITE });
      x += width * share;
    }
    r.c.rect(L + 16, top + 13, width, 24, { stroke: EDGE_STRONG, strokeWidth: 0.75 });
  });
  p.paragraph("The last part is for one accent: turquoise, teal or a light tint. A page never shows all accents together.");
  swatches("Light tints for boxes and labels", TINTS, 4, 16);
  swatches("PDF documents", PAPER, 4, 16);
  swatches("The three email designs", MAIL, 8, 16);
  swatches("Accents of covers and chapters", ACCENT, 4, 16);
  {
    const pairs: [string, string, string, string][] = [
      ["Ink on White", "#121826", "#FFFFFF", "Headings and text"], ["Deep Navy on White", "#0B2545", "#FFFFFF", "Headings, second button"], ["Royal Blue on White", "#1565C0", "#FFFFFF", "Links and labels"], ["Muted on White", "#52677C", "#FFFFFF", "Descriptions"],
      ["White on Deep Navy", "#FFFFFF", "#0B2545", "Main button"], ["Turquoise on Deep Navy", "#45D9D2", "#0B2545", "Highlights on dark areas"], ["Teal on White", "#1FA9A2", "#FFFFFF", "Lines and large icons only"], ["Turquoise on White", "#45D9D2", "#FFFFFF", "Areas only, never text"],
    ];
    const row = 28;
    p.frame("Which pairs are easy to read", 4 * row, (top) => {
      const { w, x } = cell(2);
      pairs.forEach(([title, front, back, use], i) => {
        const y = top + Math.floor(i / 2) * row;
        const ratio = contrast(front, back);
        r.box(x(i) + 14, y + 6, 34, 17, { fill: hex(back), stroke: EDGE_STRONG, radius: 4 });
        r.centred("Aa", x(i) + 31, y + 18, { font: r.f.bold, size: 9, color: hex(front) });
        r.text(title, x(i) + 58, y + 13, { font: r.f.bold, size: 8, color: BLACK });
        r.text(use, x(i) + 58, y + 23, small(7.2));
        r.right(ratio.toFixed(1), x(i) + w - 32, y + 17.4, { font: mono, size: 8.6, color: BLACK });
        verdict(ratio >= 4.5, x(i) + w - 19, y + 14.4);
      });
      p.grid(top, 4 * row, 2, 4);
    });
    p.paragraph("The number is the contrast (WCAG 2). Normal text needs 4.5 or more, large text and icons need 3. The CMYK values are calculated: ask the printer for a proof, because blue tones change on paper.");
  }

  // ---- 5
  p.chapter("Typography", "The three fonts of the website, shown with their letters, and the fonts of documents and emails. With the exact sizes, weights and line heights of headings, text, labels and menus as they stand on the live pages.", "Three fonts are enough for the website. All of them are free fonts from Google Fonts with an open licence.");
  {
    const fonts: [string, PDFFont, string, string][] = [
      ["Poppins", poppinsSemi, "Headings, text, menus and buttons. The voice of the brand.", "Regular 400, Medium 500, SemiBold 600, Bold 700, ExtraBold 800"],
      ["Lora", lora, "The large headlines of the start page, with the second line in italics.", "Regular 400, Medium 500, Italic 400"],
      ["JetBrains Mono", mono, "Small labels in capitals, codes, reference numbers, email addresses in lists.", "Regular 400, Medium 500, SemiBold 600"],
    ];
    const row = 78;
    p.frame("The fonts of the website", row * fonts.length, (top) => {
      fonts.forEach(([title, font, use, weights], i) => {
        const y = top + i * row;
        const x = L + 118;
        r.centred("Aa", L + 50, y + 54, { font, size: 42, color: BLACK });
        r.text(title, x, y + 21, { font, size: 15, color: BLACK });
        r.text(use, x, y + 35, small(8.4));
        r.text("ABCDEFGHIJKLMNOPQRSTUVWXYZ  abcdefghijklmnopqrstuvwxyz", x, y + 50, { font, size: 8.4, color: BLACK });
        r.text(`0123456789  \u20b9 & ? ! @ %     ${weights}`, x, y + 63.5, small(7.6));
      });
      r.c.rect(L + 100, top, 0.75, row * fonts.length, { fill: EDGE });
      p.grid(top, row * fonts.length, 1, fonts.length);
    });
    const sizes: [string, PDFFont, number, string, string][] = [
      ["Where logic meets", lora, 24, "Headline of the start page", "Lora 500, 84 px, line 0.94, spacing -5.6 px"],
      ["Simple, Transparent Pricing", poppinsExtra, 15.6, "Title of a page", "Poppins 800, 48 px, line 1.08, spacing -1.2 px"],
      ["Explore All 20 Services", r.f.title, 13.8, "Title of a section", "Poppins 700, 30 to 36 px, line 1.15"],
      ["Full Stack Web Development", r.f.title, 11.5, "Title of a card", "Poppins 700, 20 to 24 px, line 1.35"],
      ["Every service has a published starting price.", poppins, 9.2, "Text", "Poppins 400, 16 px, line 26 px"],
      ["IN SHORT", mono, 7.6, "Label", "JetBrains Mono 600, 11 px, spacing 1.1 px, capitals"],
      ["SERVICES", r.f.title, 7.8, "Menu", "Poppins 700, 12 px, spacing 0.7 px, capitals"],
    ];
    const line = 34;
    p.frame("Sizes on the website", line * sizes.length, (top) => {
      sizes.forEach(([sample, font, size, title, spec], i) => {
        const middle = top + i * line + line / 2;
        r.text(sample, L + 16, middle + size * 0.35, { font, size, color: BLACK, spacing: font === mono ? 0.8 : undefined });
        r.text(title, L + CW / 2 + 16, middle - 1.6, { font: r.f.bold, size: 8.4, color: BLACK });
        r.text(spec, L + CW / 2 + 16, middle + 9.4, small(7.4));
      });
      p.grid(top, line * sizes.length, 2, sizes.length);
    });
  }
  p.group("Documents and emails", [
    ["Emails", "Titles in Newsreader or Instrument Serif, text in DM Sans, Poppins or Helvetica, a greeting in La Belle Aurore"],
    ["Poppins Bold", "Titles and headings of sections, in black"],
    ["Inter", "All text, tables and amounts. The rupee sign and all numbers are easy to read."],
    ["Montserrat", "Only for the name of the company at the top and in the footer"],
    ["Noto Sans Tamil", "When somebody has written in Tamil, for example an address"],
  ]);
  p.list("Rules for text", [
    "One headline per page. Titles are short and end without a full stop, except the main slogan.",
    "Text is aligned to the left. Titles, covers and short messages may be centred.",
    "A line has 45 to 80 letters. On phones, text is never smaller than 14 px, and form fields have 16 px.",
    "Bold is for names, amounts and dates. Italics belong to the slogan only.",
  ]);
  p.frame("The fonts at work", 232, (top) => {
    const { w, x, mid } = cell(2);
    const width = w - 44;
    const a = x(0) + 22;
    r.text("AI AGENTS", a, top + 32, { font: mono, size: 7.4, color: hex("#1565C0"), spacing: 0.8 });
    ["Answers for your", "customers, day and night"].forEach((line, i) => r.text(line, a, top + 54 + i * 18, { font: poppinsExtra, size: 14.2, color: hex("#121826") }));
    wrap("Your agent answers from your approved content, saves the enquiry and hands over to your team when a person is needed.", poppins, 8.6, width).forEach((line, i) => r.text(line, a, top + 94 + i * 14, { font: poppins, size: 8.6, color: hex("#52677C") }));
    pill(a, top + 154, 118, 28, "Book Consultation", { fill: hex("#0B2545"), text: WHITE, radius: 14, size: 8.2 });
    const d = x(1) + 22;
    r.text("1. SCOPE OF THE WORK", d, top + 33, { font: r.f.title, size: 8.6, color: BLACK, spacing: 0.9 });
    r.c.rect(d, top + 39, width, 1.5, { fill: SKY });
    r.rich([{ text: "Logic Intelligence Technologies", strong: true }, { text: " builds the website described in the quotation. The work begins on ", strong: false }, { text: "5 January 2027", strong: true }, { text: " and is handed over in two milestones.", strong: false }], 8.4, width).forEach((line, i) => r.drawLine(line, d, top + 56 + i * 12.4, 8.4));
    r.c.rect(d, top + 118, width, 17, { fill: hex("#BAE6FD") });
    r.text("Milestone", d + 8, top + 129.4, { font: r.f.bold, size: 7.4, color: BLACK });
    r.right("Amount", d + width - 8, top + 129.4, { font: r.f.bold, size: 7.4, color: BLACK });
    [["Start of the work", "\u20b915,000.00"], ["Final handover", "\u20b915,000.00"]].forEach(([title, amount], i) => {
      r.text(title, d + 8, top + 148 + i * 19, small(8));
      r.right(amount, d + width - 8, top + 148 + i * 19, { font: r.f.semi, size: 8, color: BLACK });
      r.c.rect(d, top + 154 + i * 19, width, 0.75, { fill: ROW_LINE });
    });
    r.c.rect(L, top + 204, CW, 0.75, { fill: EDGE });
    name("On the website", mid(0), top + 216, 7.8);
    note("Poppins, with a label in JetBrains Mono", mid(0), top + 226, 7.2);
    name("In a document (sample text)", mid(1), top + 216, 7.8);
    note("Poppins Bold and Inter, all black", mid(1), top + 226, 7.2);
    p.grid(top, 232, 2);
  });

  // ---- 6
  p.chapter("Layout and components", "How a page is built: the grid and the widths of the screens, curved corners, lines and shadows, and the buttons, cards, labels and form fields of the website, drawn with their real colours.", "A page is quiet and even: a white background, boxes of the same width, curved corners and one clear next step.");
  p.frame("Buttons", 86, (top) => {
    const { mid } = cell(4);
    const navy = hex("#0B2545");
    const samples: [string, string, Parameters<typeof pill>[5], string][] = [
      ["Main action", "Book Consultation", { fill: navy, text: WHITE, radius: 15 }, "Navy, full curve"],
      ["In sections", "View Pricing", { fill: hex("#121826"), text: WHITE, radius: 7.5 }, "Ink, corners of 12 px"],
      ["Second action", "Explore Our Work", { fill: WHITE, stroke: hex("#CBD5E1"), text: navy, radius: 15 }, "White with a line"],
      ["PDF documents", "Review & Sign", { fill: hex("#BAE6FD"), stroke: SKY, text: BLACK, radius: 15 }, "Sky, black text"],
    ];
    samples.forEach(([title, label, style, use], i) => {
      pill(mid(i) - 52, top + 16, 104, 30, label, { ...style, size: 8.2 });
      name(title, mid(i), top + 64);
      note(use, mid(i), top + 76);
    });
    p.grid(top, 86, 4);
  });
  p.points(["A page has one main button. Its text names the action: Book Consultation, Send Enquiry, Download PDF.", "Every button is at least 44 px high, so that a thumb can hit it. Keyboard users see a clear frame around it."]);
  p.frame("Card, label and form field", 150, (top) => {
    const { w, x, mid } = cell(3);
    const inner = w - 28;
    for (const i of [0, 1, 2]) r.box(x(i) + 14, top + 14, inner, 98, { fill: WHITE, stroke: hex("#DFE7EF"), radius: 14 });
    let left = x(0) + 27;
    r.text("TRANSPARENT PRICES", left, top + 33, { font: mono, size: 6.6, color: hex("#1565C0"), spacing: 0.6 });
    r.text("Digital Launch Pack", left, top + 50, { font: r.f.title, size: 10, color: hex("#121826") });
    evenLines("For a new business that wants to be found online.", poppins, 7.8, inner - 26).forEach((line, n) => r.text(line, left, top + 65 + n * 11.6, { font: poppins, size: 7.8, color: hex("#52677C") }));
    r.text("Read more", left, top + 100, { font: poppinsSemi, size: 7.8, color: hex("#1565C0") });
    ([["In active development", "#E7F3FF", "#0B4A94"], ["AI function", "#F1ECFF", "#4B3594"], ["Please check", "#FFF4D9", "#7A4B05"]] as const).forEach(([label, fill, text], n) => pill(mid(1) - 55, top + 25 + n * 27, 110, 20, label, { fill: hex(fill), text: hex(text), radius: 10, size: 7.6 }));
    left = x(2) + 27;
    r.text("Work email", left, top + 38, { font: poppinsSemi, size: 7.8, color: hex("#121826") });
    r.box(left, top + 45, inner - 26, 27, { fill: WHITE, stroke: hex("#CBD5E1"), radius: 7.5 });
    r.text("name@company.in", left + 10, top + 61.4, { font: poppins, size: 7.8, color: hex("#52677C") });
    r.text("Answer in 1 business day", left, top + 86, { font: poppins, size: 7.2, color: hex("#52677C") });
    ([["Card", "Corners of 24 px, thin line"], ["Label", "Full curve, light tint"], ["Field", "44 px high, name above it"]] as const).forEach(([title, use], i) => {
      name(title, mid(i), top + 127);
      note(use, mid(i), top + 139);
    });
    p.grid(top, 150, 3);
  });
  p.frame("Corners", 82, (top) => {
    const { mid } = cell(5);
    const list: [string, number, string][] = [["8 px", 5, "Menu items"], ["12 px", 7.5, "Buttons, fields"], ["16 px", 10, "Inner boxes"], ["24 px", 15, "Cards"], ["Full", 19, "Main button, labels"]];
    list.forEach(([title, radius, use], i) => {
      r.box(mid(i) - 38, top + 15, 76, 38, { fill: BOX, stroke: EDGE_STRONG, radius });
      name(title, mid(i), top + 37);
      note(use, mid(i), top + 69);
    });
    p.grid(top, 82, 5);
  });
  p.frame("Messages", 70, (top) => {
    const { w, x, mid } = cell(3);
    const list: [string, string, string, string][] = [["Done", "Your enquiry has been sent.", "#E7F8EE", "#8AD8AC"], ["Please check", "Your plan ends in 7 days.", "#FFF6DB", "#F0CB62"], ["Not possible", "This hour is already booked.", "#FDECEA", "#F0A79F"]];
    list.forEach(([title, text, fill, edge], i) => {
      r.box(x(i) + 14, top + 12, w - 28, 46, { fill: hex(fill), stroke: hex(edge), radius: 10 });
      name(title, mid(i), top + 31);
      note(text, mid(i), top + 45, 8);
    });
    p.grid(top, 70, 3);
  });
  p.frame("How a page is built", 292, (top) => {
    const w = 288;
    const x = L + 14;
    const y = top + 12;
    const h = 268;
    const line = hex("#CBD5E1");
    const grey = hex("#DFE7EF");
    r.box(x, y, w, h, { fill: WHITE, stroke: EDGE_STRONG, radius: 10 });
    r.logo(r.lit, x + 14, y + 8, 20);
    for (let i = 0; i < 5; i += 1) r.box(x + 76 + i * 28, y + 15.5, 20, 5, { fill: grey, radius: 2.5 });
    r.box(x + w - 64, y + 10, 50, 16, { fill: hex("#121826"), radius: 8 });
    r.c.rect(x, y + 36, w, 0.75, { fill: grey });
    const m = x + w / 2;
    r.box(m - 30, y + 50, 60, 5, { fill: hex("#1565C0"), radius: 2.5 });
    r.box(m - 90, y + 62, 180, 13, { fill: hex("#121826"), radius: 4 });
    r.box(m - 70, y + 84, 140, 5, { fill: line, radius: 2.5 });
    r.box(m - 50, y + 94, 100, 5, { fill: line, radius: 2.5 });
    r.box(m - 70, y + 109, 66, 17, { fill: hex("#0B2545"), radius: 8.5 });
    r.box(m + 4, y + 109, 66, 17, { fill: WHITE, stroke: line, radius: 8.5 });
    for (let i = 0; i < 3; i += 1) {
      const cx = x + 14 + i * 88.5;
      r.box(cx, y + 142, 83, 64, { fill: WHITE, stroke: grey, radius: 9 });
      r.box(cx + 10, y + 152, 12, 12, { fill: hex("#E7F3FF"), radius: 4 });
      r.box(cx + 10, y + 171, 46, 5.5, { fill: hex("#121826"), radius: 2.5 });
      r.box(cx + 10, y + 182, 62, 4, { fill: line, radius: 2 });
      r.box(cx + 10, y + 190, 50, 4, { fill: line, radius: 2 });
    }
    r.box(x + 0.6, y + 222, w - 1.2, h - 222.6, { fill: hex("#F8FAFC"), radius: 9.5 });
    r.c.rect(x + 0.6, y + 222, w - 1.2, 12, { fill: hex("#F8FAFC") });
    r.c.rect(x, y + 222, w, 0.75, { fill: grey });
    for (let i = 0; i < 6; i += 1) r.box(m - 126 + i * 44, y + 232, 32, 4, { fill: line, radius: 2 });
    r.logo(r.lit, m - 9, y + 243, 18);
    const notes: [string, string][] = [
      ["Menu bar", "Logo at the left, menu in the middle, one button at the right"],
      ["Label and title", "A small label in blue, then one title of up to eight words"],
      ["Text", "Two or three sentences in slate, in the middle of the page"],
      ["Actions", "The main button in navy and, if needed, a second one with a line"],
      ["Cards", "Same width, same height, the same order inside each card"],
      ["Footer", "Links, ways to reach us, logo, Udyam number and closing line"],
    ];
    const n = L + 316;
    const step = 292 / notes.length;
    notes.forEach(([title, text], i) => {
      const lines = wrap(text, r.f.regular, 7.8, R - n - 44);
      const from = top + i * step + (step - 11 - lines.length * 10.4) / 2;
      r.c.page.drawCircle({ x: n + 18, y: H - (top + i * step + step / 2), size: 8, color: hex("#BAE6FD"), borderColor: SKY, borderWidth: 0.75 });
      name(String(i + 1), n + 18, top + i * step + step / 2 + 2.9, 8);
      r.text(title, n + 36, from + 7.8, { font: r.f.bold, size: 8.4, color: BLACK });
      lines.forEach((part, k) => r.text(part, n + 36, from + 19 + k * 10.4, small(7.8)));
      if (i) r.c.rect(n, top + i * step, R - n, 0.75, { fill: EDGE });
    });
    r.c.rect(n, top, 0.75, 292, { fill: EDGE });
  });
  p.group("Rules for the layout", [
    ["Screens", "The layout changes at 640, 768, 1024, 1280 and 1536 px. Check every page at 320, 390, 768, 1024, 1440 and 1920 px."],
    ["Alignment", "Boxes in a row have the same width and the same height. Their content begins on the same line."],
    ["Lines before shadows", "A thin line (#DFE7EF) separates areas. A shadow is only a soft hint: 0 8 px 28 px, ink at 5%."],
    ["Messages", "The word carries the meaning and the colour supports it. Nobody has to see the colour to understand it."],
    ["Space", "Steps of 4 px. More space between two topics than between a title and its text."],
    ["Motion", "Short and quiet, up to 0.3 seconds, and switched off for people who prefer less motion."],
    ["No overflow", "Long names, addresses and amounts wrap inside their box. Nothing is cut off, on the screen or in a PDF."],
  ]);

  // ---- 7
  p.chapter("Voice and wording", "How we speak to clients, partners and applicants, in English and in Tamil. With a list of words that we use and words that we leave out, examples of good messages, and the claims that we never make.", "We write as we would explain something to a person at the same table: friendly, exact and without big words.");
  p.group("How we write", [
    ["Say the result first", "Your consultation is confirmed. Then come the date, the link and the next step."],
    ["Use everyday words", "We build and look after your website, not: we orchestrate digital ecosystems."],
    ["Name the next step", "Every message ends with what happens now, who does it and by when."],
    ["Stay with the facts", "Answer within 1 business day, not: fast support. Starting price, not: best price."],
    ["Admit a mistake", "Say what went wrong, what it means for the reader, and what we do about it."],
  ]);
  p.heading("Words we use", 120);
  table(r, [{ title: "Write", width: 34, bold: true }, { title: "Instead of", width: 30 }, { title: "Because", width: 36 }], [
    ["Book Consultation", "Free call, free demo, free trial", "The consultation has a price. Nothing is advertised as free."],
    ["Starting price, from ₹...", "Cheap, lowest price", "The price list is public, the scope decides the final price."],
    ["Written scope", "Requirements gathering", "The reader understands at once what he receives."],
    ["In development, in pilot", "Coming soon, launching", "It says honestly what exists today."],
    ["Your team, a person", "Human-in-the-loop", "It is clear who decides."],
    ["Answers from your approved content", "100% accurate AI", "No AI is always right."],
    ["Client, member, applicant", "User, lead, resource", "We speak about people."],
  ], 8);
  p.list("What we never claim", [
    "Certificates that we do not hold, such as ISO 27001 or SOC 2",
    "Numbers of clients, revenue or savings that nobody has checked",
    "A client as a reference without the written consent of the client",
    "That a competitor is worse. We speak about our own work.",
  ]);
  p.heading("English and Tamil", 60);
  p.paragraph("Documents, agreements and emails are in English. Our products and agents also answer in Tamil and in Tanglish, when the person writes that way. A document is written in one language; only names and addresses may stay in Tamil.");

  // ---- 8
  p.chapter("Pictures, icons and video", "Which pictures fit the brand and which do not, the style of the icons, and the rules for screenshots, for portraits and for short videos, so that everything we show is real and allowed.", "Pictures show real work or a quiet idea. A picture that says nothing is left out.");
  doAndAvoid("Pictures", [
    "Black-and-white portraits on a white background, as on the start page",
    "Real screens of our own products and of the website",
    "Drawings of a system: boxes, arrows and short names",
    "Pictures of at least 1,080 px for posts and twice the shown size on websites",
  ], [
    "Stock photos of handshakes and meetings, and screens of a client without written consent",
    "Robots, glowing brains and other clichés of artificial intelligence",
    "Text on a picture. Text stands beside or below it, on white.",
    "Pictures of people that were made by AI and are shown as real clients",
  ]);
  p.frame("Icons", 62, (top) => {
    const { mid } = cell(8);
    ([["calendar", "Date"], ["person", "Person"], ["code", "Software"], ["bot", "AI agent"], ["layers", "Products"], ["message", "Message"], ["globe", "Website"], ["pin", "Place"]] as const).forEach(([icon, title], i) => {
      p.badge(icon, mid(i), top + 24, 13);
      note(title, mid(i), top + 52);
    });
    p.grid(top, 62, 8);
  });
  p.paragraph("We use the line icons of Lucide: one colour, a line of 2 px, no filling. An icon stands beside a word and does not replace it. Emojis are not used in documents, emails and buttons.");
  p.group("Screenshots and video", [
    ["Screenshots", "Sample data only, one function per picture, on white with a thin line and corners of 16 px"],
    ["Length", "15 to 60 seconds for posts, up to 3 minutes for an explanation. The topic is visible in the first second."],
    ["Text", "Subtitles in English, because many people watch without sound"],
    ["End", "The logo on white with the closing line and the address of the website"],
  ]);

  // ---- 9
  p.chapter("Documents and emails", "The common design of agreements, quotations, reports and emails: header, footer, lines, boxes and QR codes. With the parts that every document carries, and the two documents that keep their own design.", "A PDF of the company is recognised at once: white paper, black text, light sky blue lines and the round logo. Emails have three designs of their own.");
  p.group("PDF documents", [
    ["Paper", "A4, white from edge to edge, without coloured bars at the top or at the bottom"],
    ["Header", "The logos at the left. The name, the website and the email address at the right, centred below each other."],
    ["Headings", "Poppins Bold in capitals with a sky blue line below"],
    ["Text", "Inter in black. Names, amounts and dates are bold."],
    ["Tables", "The head is light sky blue with black text, the rows are separated by thin lines"],
    ["Footer", "The reference at the left, the logo with name and place in the middle, the page number at the right"],
    ["QR code", "Always black on white, with the address below it"],
    ["Seal", "Signed documents carry a SHA-256 code that anyone can check on the website"],
    ["Exception", "Invoices and receipts keep their own design in black and white"],
  ]);
  p.group("Emails", [
    ["Three designs", "Two (pink): welcome and onboarding. Three (blue): payments and documents. Four (brown): sign-in and notices."],
    ["Order", "Logo and name, title with a picture, important facts, text, one button, address and links"],
    ["Boxes", "All boxes have the same width and corners of 16 px, never an outline. Titles inside are centred."],
    ["Contrast", "Dark text on a light ground. Behind text on a photo there is always a plain dark colour, because many mail programs hide pictures."],
    ["Sender", `${COMPANY.legalName}, with ${COMPANY.email} as the address for answers`],
    ["Subject", "The result and the reference, for example: Your quotation LIT-QT-2026-0001 is ready"],
  ]);

  // ---- 10
  p.chapter("Channels", "The official addresses of the company, what we publish on each channel and in which form, and the rules for answers, comments and messages. An address that is not in this list does not belong to us.", "We publish the same facts everywhere and change only the length and the form.");
  const short = (url: string) => url.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, "");
  table(r, [{ title: "Channel", width: 14, bold: true }, { title: "Official address", width: 41 }, { title: "What we publish", width: 45 }], [
    ["Website", short(COMPANY.websiteUrl), "Services, prices, products, work and legal texts. Everything else links back to it."],
    ["LinkedIn", short(COMPANY.linkedinUrl), "Projects, how we build, open roles. Up to 1,300 letters, one picture or a document."],
    ["Instagram", short(COMPANY.instagramUrl), "Short videos and picture series: one idea in five to seven pictures"],
    ["YouTube", short(COMPANY.youtubeUrl), "Explanations and product tours, with subtitles"],
    ["X", short(COMPANY.xUrl), "Short technical notes and news about the products"],
    ["Threads", short(COMPANY.threadsUrl), "Thoughts from daily work, in a relaxed tone"],
    ["Facebook", short(COMPANY.facebookUrl), "News for businesses in and around Coimbatore"],
    ["Telegram", short(COMPANY.telegramUrl), "The bot that answers questions about the company"],
    ["WhatsApp", COMPANY.phone, "Conversations with clients. No advertising without consent."],
    ["Email", COMPANY.email, "Enquiries, quotations, documents and support"],
  ], 8);
  p.list("A good post", [
    "Begins with the use for the reader, not with the name of the company",
    "Contains one idea, one picture and one link",
    "Names the stage of a product honestly: available, in pilot or in development",
    "Uses three to five hashtags that describe the topic, such as #Coimbatore or #WebDevelopment",
    "Is read by a second person when it names a client, a price or a law",
  ]);
  p.group("Answers and comments", [
    ["Time", "Within 1 business day, Monday to Saturday, 10:00 to 19:00 (Indian time)"],
    ["Criticism", "Thank the person, ask for the facts and continue by email or phone. Never argue in public."],
    ["Personal data", "Never ask for passwords, card numbers or identity documents in a chat or a comment."],
  ]);
  p.heading("Hashtags and links", 40);
  p.paragraph("The name of the company as a hashtag is #LogicIntelligenceTechnologies. Links always lead to our own domain, logicintelligencetechnologies.in, and are not shortened.");

  // ---- 11
  p.chapter("The brand in use", "Three real examples from today: the start page of the website, a page on a phone and an email. They show how the logo, the colours, the fonts and the words of this book work together.", "The rules of this book in three examples, taken from the live website and the emails.");
  {
    r.y += 2;
    const h = (CW * 700) / 1120;
    await p.framed("use-website.jpg", L, r.y, CW, h, 10);
    r.y += h + 6;
    p.entries([["Start page", "The slogan in Lora on white, the main button in navy, the second button with a line. Blue shows only the active menu item."]]);
    r.y += 12;
    const top = r.y;
    const height = 208;
    const phone = (height * 468) / 960;
    const mail = (height * 620) / 848;
    await p.framed("use-phone.jpg", L, top, phone, height, 10);
    await p.framed("use-email.jpg", L + phone + 18, top, mail, height, 10);
    const x = L + phone + 18 + mail + 20;
    let y = top;
    for (const [name, text] of [["Phone", "The same order as on a large screen. Labels in JetBrains Mono, titles in Poppins, rounded buttons that a thumb can reach."], ["Email", "Design Three: a warm photo, the facts in blue boxes, one button in wine red. The names in this example are sample data."]] as const) {
      r.text(name, x, y + 9, { font: r.f.bold, size: 8.8, color: BLACK });
      const lines = wrap(text, r.f.regular, 8.4, R - x);
      lines.forEach((line, i) => r.text(line, x, y + 22 + i * 12, small(8.4)));
      y += 22 + lines.length * 12 + 12;
    }
    r.y = top + height;
  }

  // ---- 12
  p.chapter("Check before you publish", "A list of twelve questions for every page, document, post and email, and the person who decides when something is not in this book. If all answers are yes, it can go out.", "Go through these questions before something leaves the company.");
  {
    const questions = [
      "Is the name Logic Intelligence Technologies written in full at least once?",
      "Are the names of products and models spelled as in chapter 2?",
      "Is the logo complete, sharp and free on all sides?",
      "Is the background white, and is there only one accent colour?",
      "Can all text be read easily, also on a phone and in a printout?",
      "Do boxes in a row have the same width and the same corners?",
      "Is there one main message and one clear next step?",
      "Is every price, date and number correct today?",
      "Is the stage of each product stated honestly?",
      "Are all names, pictures and logos of other people used with consent?",
      "Is there no personal data and no sample text left?",
      "Do all links work, and do they lead to an official address?",
    ];
    const row = 25;
    p.frame("Twelve questions", row * questions.length, (top) => {
      questions.forEach((question, i) => {
        const y = top + i * row;
        r.box(L + 18, y + 7, 11, 11, { stroke: BLACK, radius: 2.4 });
        name(String(i + 1), L + 58, y + 15.8, 8.8);
        r.text(question, L + 86, y + 15.8, small(8.8));
      });
      r.c.rect(L + 46, top, 0.75, row * questions.length, { fill: EDGE });
      r.c.rect(L + 72, top, 0.75, row * questions.length, { fill: EDGE });
      p.grid(top, row * questions.length, 1, questions.length);
    });
  }
  p.group("Who decides", [
    ["Brand and exceptions", `${COMPANY.founder.name}, Founder & CEO`, COMPANY.emails.vikash],
    ["Logo files and templates", "On request by email", COMPANY.email],
    ["Using our brand", "Clients, partners and the press may show the logo when they write about a common project. Please send us the page or the draft first."],
    ["This book", `Version ${VERSION}. It replaces the brand book of September 2026, including its colours, prices, phone number and slogan.`],
  ]);
  return p.finish("Brand Book");
}
