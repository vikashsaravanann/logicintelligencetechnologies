/**
 * Building blocks of the letter templates (LIT Template One to Four and the
 * simple letter). Plain functions without React or server code: the browser
 * uses them for the live preview, the server for the email that is sent.
 *
 * Every text goes through `ctx.text()` and so on. That registers a field, so the
 * form in Admin shows exactly the texts that stand in the letter.
 */
import { COMPANY } from "@/config/company";
import { oneLineName } from "@/lib/brand-name";

/** What the browser has to draw, because mail programs do not know the fonts. */
export interface HeadStyle {
  font: FontName; size: number; line: number; color: string; track?: number;
  /** Words between *stars*. */
  accent?: { font?: FontName; color?: string; size?: number; track?: number };
  /** Second accent colour for every other *word*. */
  accent2?: string;
  align?: "left" | "center";
  /** Template One: capitals mixed with enlarged small letters. */
  mixed?: boolean;
  /** Template One: the *word* stands small over the lower edge of the big one. */
  over?: { size: number; ground: string };
  /** Horizontal squeeze, 1 = none. */
  squeeze?: number;
  tilt?: number;
}
export type FontName = "Manrope" | "Poppins" | "DM Sans" | "Newsreader" | "Instrument Serif" | "Instrument Serif Italic" | "La Belle Aurore";
export interface Card { fill: string; ink: string; tilt: number; icon?: string }
export type Art =
  | { draw: "head"; w: number; style: HeadStyle }
  | { draw: "tags"; w: number; h: number; photo: string }
  | { draw: "phone"; w: number; h: number; photo: string }
  | { draw: "cards"; w: number; h: number; look: "stats" | "notes"; cards: Card[] };

export type SlotKind = "line" | "text" | "head" | "drawing" | "picture";
export interface Slot { key: string; label: string; kind: SlotKind; value: string; standard: string; art?: Art; /** size of a picture place, for a new picture */ size?: [number, number] }
export interface Picture { url: string; w: number; h: number }

/** The facts about the business and the message; the texts of all templates begin with them. */
export interface LetterBase {
  business: string; website: string; domain: string; found: string; fault: string; price: string; duration: string; checkedOn: string;
  /** Paragraphs of the message, divided by an empty line. */
  message: string; subject: string; foreign: boolean; paidAfter: boolean;
  /** Picture of the fault on a phone, if there is one. */
  shot: string | null;
  /** True for the letter that sends the picture and the price. */
  showShot: boolean;
  /** The word that a tap on the button writes into the answer. */
  answer: string; button: string;
  /** Where the address was found: "on your website". */
  source: string;
}
export interface LetterInput {
  base: LetterBase; values: Readonly<Record<string, string>>; pictures: Readonly<Record<string, Picture>>;
  /** https://…/email-assets */
  assets: string; unsubscribe: string;
}
export interface Letter { html: string; text: string; subject: string; slots: Slot[] }

export const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
export const plain = (s: string) => s.replace(/\*([^*\n]+)\*/g, "$1");
/** Pictures may only come from our own website and our own storage. */
export const safeUrl = (u: string) => (/^(https:\/\/|blob:|data:image\/(png|jpeg);base64,)/.test(u) ? u.replace(/"/g, "%22") : "");
const REPLY_TO = COMPANY.emails.hello;
export const SITE = COMPANY.websiteUrl.replace(/\/$/, "");

export class Ctx {
  readonly slots: Slot[] = [];
  readonly b: LetterBase;
  constructor(readonly input: LetterInput) { this.b = input.base; }
  private slot(key: string, label: string, kind: SlotKind, standard: string, extra: Partial<Slot> = {}): string {
    const value = this.input.values[key] ?? standard;
    if (!this.slots.some((s) => s.key === key)) this.slots.push({ key, label, kind, value, standard, ...extra });
    return value;
  }
  /** One line of text. */
  line(key: string, label: string, standard: string): string { return esc(this.slot(key, label, "line", standard)); }
  /** Several paragraphs, divided by an empty line. */
  text(key: string, label: string, standard: string, style: string): string {
    const parts = this.slot(key, label, "text", standard).split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
    return parts.map((p, i) => `<p style="margin:${i ? "0.95em" : "0"} 0 0;${style}">${esc(p).replace(/\n/g, "<br>")}</p>`).join("");
  }
  raw(key: string): string { return this.slots.find((s) => s.key === key)?.value ?? ""; }
  asset(file: string): string { return `${this.input.assets}/${file}`; }
  img(file: string, w: number, h: number, alt = "", cls = "", style = ""): string {
    const src = /^(https:|blob:|data:)/.test(file) ? safeUrl(file) : this.asset(file);
    return `<img src="${src}" width="${w}" height="${h}" alt="${esc(alt)}"${cls ? ` class="${cls}"` : ""} style="display:block;border:0;width:${w}px;max-width:100%;height:auto;${style}">`;
  }
  /** The complete round company logo, and the company name beside it: always on one line, on a phone too. */
  brand(o: { logo: number; font: string; size: number; color: string; space?: number; style?: string; caps?: boolean }): string {
    const name = o.caps ? COMPANY.displayName.toUpperCase() : COMPANY.displayName;
    return `<a href="${SITE}" style="text-decoration:none"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr><td width="${o.logo}" class="markbox">${this.img("logos/lit-company-round.png", o.logo, o.logo, `Logo of ${COMPANY.displayName}`, "mark", `min-width:${o.logo}px;`)}</td><td class="brand" style="padding-left:${o.space ?? 10}px;font-family:${o.font};font-size:${o.size}px;line-height:1.1;color:${o.color};white-space:nowrap;${o.style ?? ""}">${esc(name)}</td></tr></table></a>`;
  }
  /** A headline in the font of the design. Until the browser has drawn it, plain text stands there. */
  head(key: string, label: string, standard: string, w: number, style: HeadStyle, cls = ""): string {
    const value = this.slot(key, label, "head", standard, { art: { draw: "head", w, style } });
    const pic = this.input.pictures[key];
    if (!value.trim()) return "";
    if (pic) return this.img(pic.url, pic.w, pic.h, plain(value).replace(/\s*\n\s*/g, " "), cls || "fluid", style.align === "center" ? "margin:0 auto;" : "");
    const serif = /Serif|Newsreader|Belle/.test(style.font);
    return `<div style="font-family:${serif ? "Georgia,serif" : "Helvetica,Arial,sans-serif"};font-size:${Math.round(style.size * 0.82)}px;line-height:1.15;color:${style.color};text-align:${style.align ?? "left"}">${esc(plain(value)).replace(/\n/g, "<br>")}</div>`;
  }
  /** A drawing that contains words, for example tilted cards. One line for each card: "big | small". */
  drawing(key: string, label: string, standard: string, art: Art, alt = ""): string {
    const value = this.slot(key, label, "drawing", standard, { art });
    const pic = this.input.pictures[key];
    const [w, h] = art.draw === "head" ? [art.w, 60] : [art.w, art.h];
    return pic ? this.img(pic.url, pic.w, pic.h, alt || value.replace(/\s*\n\s*/g, ", ").replace(/\s*\|\s*/g, ": "), "fluid", "margin:0 auto;") : `<div style="height:${h}px;width:${w}px;max-width:100%"></div>`;
  }
  /** A picture place. It can be exchanged for any picture that you may use. */
  picture(key: string, label: string, file: string, w: number, h: number, alt = "", cls = "fluid", style = ""): string {
    this.slot(key, label, "picture", file, { size: [w, h] });
    const pic = this.input.pictures[key];
    return this.img(pic ? pic.url : file, w, h, alt, cls, style);
  }
  /** The picture of the fault below the message, only in the letter that promises it. */
  shot(radius = 16): string {
    return this.b.showShot && this.b.shot ? `<div style="height:18px;line-height:18px;font-size:1px">&nbsp;</div>${this.picture("shot", "Picture of the fault", this.b.shot, 250, 541, `${this.b.website} on a phone, the place is marked`, "", `border:1px solid #d5d9de;border-radius:${radius}px;margin:0 auto;`)}` : "";
  }
  pictureUrl(key: string, label: string, file: string, w: number, h: number): string {
    this.slot(key, label, "picture", file, { size: [w, h] });
    const pic = this.input.pictures[key];
    return pic ? safeUrl(pic.url) : /^(https:|blob:|data:)/.test(file) ? safeUrl(file) : this.asset(file);
  }
  /** Opens a ready answer: the reader only has to press Send. */
  get reply(): string {
    const subject = this.input.values.subject ?? this.b.subject;
    return `mailto:${REPLY_TO}?subject=${encodeURIComponent(/^re:/i.test(subject) ? subject : `Re: ${subject}`)}&amp;body=${encodeURIComponent(this.b.answer)}`;
  }
  button(label: string, look: { fill: string; ink: string; font: string; size: number; pad: string; radius: number; border?: string; w?: number; extra?: string }, href = this.reply): string {
    return `<table role="presentation" cellpadding="0" cellspacing="0" border="0"${look.w ? ` width="${look.w}" class="fluid"` : ""} align="center" style="margin:0 auto;${look.w ? `width:${look.w}px;max-width:100%;` : ""}"><tr><td align="center" bgcolor="${look.fill}" style="background:${look.fill};border-radius:${look.radius}px;${look.border ? `border:${look.border};` : ""}"><a href="${href}" style="display:block;padding:${look.pad};font-family:${look.font};font-size:${look.size}px;line-height:1.25;color:${look.ink};text-decoration:none;${look.extra ?? ""}">${label}</a></td></tr></table>`;
  }
  /** Who writes, from where, and how it ends. The law of most countries asks for all three. */
  foot(style: { font: string; color: string; link: string; size?: number; align?: string }): string {
    const p = `font-family:${style.font};font-size:${style.size ?? 12}px;line-height:1.65;color:${style.color};text-align:${style.align ?? "center"};margin:0`;
    const a = `color:${style.link};text-decoration:underline`;
    return `<p style="${p}"><strong>${esc(COMPANY.founder.name)}</strong>, ${esc(COMPANY.founder.title)}<br>${esc(COMPANY.displayName)}<br>${esc(COMPANY.address)}<br><a href="tel:${COMPANY.phone.replace(/[^\d+]/g, "")}" style="${a}">${esc(COMPANY.phone)}</a> · <a href="mailto:${REPLY_TO}" style="${a}">${REPLY_TO}</a><br><a href="${SITE}" style="${a}">www.logicintelligencetechnologies.in</a></p>
<p style="${p};margin-top:14px">You receive this letter because your address stands ${esc(this.b.source)}. If you do not want to hear from me, answer "no" or <a href="${this.input.unsubscribe}" style="${a}">unsubscribe with one click</a>.</p>`;
  }
}

/** A table cell with a picture behind the text, also in old Outlook. */
export function ground(o: { url: string; color: string; w: number; h: number; cls?: string; style?: string; size?: string; clear?: boolean }, inner: string): string {
  return `<td${o.cls ? ` class="${o.cls}"` : ""} background="${o.url}"${o.clear ? "" : ` bgcolor="${o.color}"`} width="${o.w}" height="${o.h}" valign="top" style="width:${o.w}px;height:${o.h}px;${o.clear ? "" : `background-color:${o.color};`}background-image:url('${o.url}');background-repeat:no-repeat;background-position:center;background-size:${o.size ?? "100% 100%"};${o.style ?? ""}"><!--[if gte mso 9]><v:rect xmlns:v="urn:schemas-microsoft-com:vml" fill="true" stroke="false" style="width:${o.w}px;height:${o.h}px"><v:fill type="frame" src="${o.url}" color="${o.color}"/><v:textbox inset="0,0,0,0"><![endif]-->${inner}<!--[if gte mso 9]></v:textbox></v:rect><![endif]--></td>`;
}
export const gap = (h: number, cls = "") => `<div${cls ? ` class="${cls}"` : ""} style="height:${h}px;line-height:${h}px;font-size:1px">&nbsp;</div>`;
export const table = (w: number, inner: string, style = "", cls = "fluid") => `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="${w}"${cls ? ` class="${cls}"` : ""} align="center" style="width:${w}px;max-width:100%;margin:0 auto;border-collapse:separate;${style}">${inner}</table>`;
export const row = (inner: string, style = "", attrs = "") => `<tr><td align="center" ${attrs} style="${style}">${inner}</td></tr>`;

const FACE: Record<string, [string, string, string][]> = {
  one: [["LIT Manrope", "manrope", "200 800"]],
  two: [["LIT DM Sans", "dm-sans", "300 700"], ["LIT Newsreader", "newsreader", "300"]],
  three: [["LIT Poppins", "poppins-400", "400"], ["LIT Poppins", "poppins-500", "500"], ["LIT Poppins", "poppins-600", "600"], ["LIT Instrument", "instrument-serif", "400"]],
  four: [["LIT Instrument", "instrument-serif", "400"]],
  simple: [],
};
/** The complete document around the letter. */
export function page(ctx: Ctx, id: keyof typeof FACE, preview: string, ground: string, body: string, css = ""): string {
  const faces = FACE[id].map(([name, file, weight]) => `@font-face{font-family:'${name}';src:url('${ctx.asset(`fonts/${file}.woff2`)}') format('woff2');font-weight:${weight};font-style:normal;font-display:swap}`).join("");
  return oneLineName(`<!doctype html><html lang="en" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="x-apple-disable-message-reformatting"><meta name="format-detection" content="telephone=no,address=no,email=no,date=no"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>${esc(ctx.input.values.subject ?? ctx.b.subject)}</title><!--[if mso]><xml><o:OfficeDocumentSettings><o:AllowPNG/><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml><![endif]--><style>${faces}:root{color-scheme:light only}body{margin:0!important;padding:0!important;width:100%!important;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}table{mso-table-lspace:0;mso-table-rspace:0}img{-ms-interpolation-mode:bicubic}a{text-decoration:none}.only-phone{display:none}@media only screen and (max-width:660px){.fluid{width:100%!important;max-width:100%!important}img.fluid{height:auto!important}.stack{display:block!important;width:100%!important;max-width:100%!important;box-sizing:border-box!important}.hide{display:none!important}.center{text-align:center!important}.pad{padding-left:20px!important;padding-right:20px!important}}@media only screen and (max-width:430px){.mark,.markbox{width:46px!important;min-width:46px!important}.brand{font-size:13px!important;padding-left:8px!important}}@media only screen and (max-width:480px){.s480{display:none!important}}@media only screen and (max-width:380px){.s380{display:none!important}}@media only screen and (max-width:350px){.mark,.markbox{width:42px!important;min-width:42px!important}.brand{font-size:11.5px!important;padding-left:7px!important}.s350{display:none!important}}${css}</style></head><body style="margin:0;padding:0;background:${ground}"><div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${ground}">${esc(preview)}${"&#847;&zwnj;&nbsp;".repeat(40)}</div>${body}</body></html>`);
}
