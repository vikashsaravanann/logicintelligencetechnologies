/**
 * Draws the parts of a letter that need the fonts of the design: headlines,
 * the labels on a photo, tilted cards, the phone. Browser only. The result is a
 * sharp picture (twice the size), which looks the same in every mail program.
 */
import type { Art, Card, FontName, HeadStyle, Picture, Slot } from "./kit";

const FILES: Record<FontName, { file: string; weight: string; use: number }> = {
  Manrope: { file: "manrope", weight: "200 800", use: 500 }, Poppins: { file: "poppins-500", weight: "500", use: 500 }, "DM Sans": { file: "dm-sans", weight: "300 700", use: 500 },
  Newsreader: { file: "newsreader", weight: "300", use: 300 }, "Instrument Serif": { file: "instrument-serif", weight: "400", use: 400 }, "Instrument Serif Italic": { file: "instrument-serif-italic", weight: "400", use: 400 }, "La Belle Aurore": { file: "la-belle-aurore", weight: "400", use: 400 },
};
const SCALE = 2;
const ready = new Map<string, Promise<void>>();
/** The fonts get names of their own, so that a font of the page never slips in. */
const family = (f: FontName) => `"LIT Draw ${f}"`;
export function loadFont(f: FontName, assets: string): Promise<void> {
  const key = `${assets}|${f}`;
  if (!ready.has(key)) {
    const { file, weight } = FILES[f];
    ready.set(key, new FontFace(`LIT Draw ${f}`, `url(${assets}/fonts/${file}.woff2)`, { weight }).load().then((face) => { document.fonts.add(face); }).catch((e) => { ready.delete(key); throw e; }));
  }
  return ready.get(key)!;
}
const images = new Map<string, Promise<HTMLImageElement>>();
export function loadImage(url: string): Promise<HTMLImageElement> {
  if (!images.has(url)) {
    images.set(url, new Promise<HTMLImageElement>((ok, bad) => {
      const im = new Image();
      if (!url.startsWith("blob:") && !url.startsWith("data:")) im.crossOrigin = "anonymous";
      im.onload = () => ok(im);
      im.onerror = () => { images.delete(url); bad(new Error("The picture could not be loaded")); };
      im.src = url;
    }));
  }
  return images.get(url)!;
}

function board(w: number, h: number): { c: HTMLCanvasElement; x: CanvasRenderingContext2D } {
  const c = document.createElement("canvas");
  c.width = Math.ceil(w * SCALE);
  c.height = Math.ceil(h * SCALE);
  const x = c.getContext("2d")!;
  x.scale(SCALE, SCALE);
  x.textBaseline = "alphabetic";
  x.imageSmoothingQuality = "high";
  return { c, x };
}
export function toBlob(c: HTMLCanvasElement, jpeg = false): Promise<Blob> {
  return new Promise((ok, bad) => c.toBlob((b) => (b ? ok(b) : bad(new Error("The picture could not be made"))), jpeg ? "image/jpeg" : "image/png", 0.86));
}

interface Glyphs { text: string; font: FontName; size: number; color: string; track: number; mixed: boolean; accent: boolean }
// Capitals mixed with enlarged small letters, as in the design of Template One.
const SMALL = "AENRU";
const RATIO = 0.72 / 0.54;
function setFont(x: CanvasRenderingContext2D, f: FontName, size: number, weight = FILES[f].use): void {
  x.font = `${weight} ${size}px ${family(f)}`;
}
/** Draws (or only measures) one piece of a line; returns its width. */
function piece(x: CanvasRenderingContext2D, g: Glyphs, left: number, base: number, draw: boolean, outline?: string): number {
  if (g.mixed && /[A-Z]{2,}/.test(g.text)) {
    let at = left;
    for (const ch of g.text) {
      const low = SMALL.includes(ch);
      const caps = /[A-Z0-9?!]/.test(ch);
      setFont(x, g.font, low ? g.size * RATIO : g.size, low ? 480 : caps ? 690 : 560);
      if (draw) { x.fillStyle = g.color; x.fillText(low ? ch.toLowerCase() : ch, at, base); }
      at += x.measureText(low ? ch.toLowerCase() : ch).width + g.size * g.track * (ch === " " ? 0 : 1);
    }
    return at - left;
  }
  setFont(x, g.font, g.size);
  x.letterSpacing = `${(g.size * g.track).toFixed(2)}px`;
  const w = x.measureText(g.text).width;
  if (draw) {
    if (outline) { x.strokeStyle = outline; x.lineWidth = g.size * 0.17; x.lineJoin = "round"; x.strokeText(g.text, left, base); }
    x.fillStyle = g.color;
    x.fillText(g.text, left, base);
  }
  x.letterSpacing = "0px";
  return w;
}
function pieces(line: string, s: HeadStyle, size: number, count: { n: number }): Glyphs[] {
  const out: Glyphs[] = [];
  const k = size / s.size;
  for (const part of line.split(/(\*[^*]+\*)/).filter(Boolean)) {
    const accent = part.length > 2 && part.startsWith("*") && part.endsWith("*");
    const a = accent ? s.accent : undefined;
    const color = accent ? (s.accent2 && count.n++ % 2 === 1 ? s.accent2 : a?.color ?? s.color) : s.color;
    for (const w of (accent ? part.slice(1, -1) : part).split(/(\s+)/).filter(Boolean)) out.push({ text: w, font: a?.font ?? s.font, size: (a?.size ?? s.size) * k, color, track: a?.track ?? (a?.font ? 0 : s.track ?? 0), mixed: !!s.mixed, accent });
  }
  return out;
}
interface Line { parts: Glyphs[]; width: number }
function lay(x: CanvasRenderingContext2D, value: string, s: HeadStyle, size: number, max: number): { lines: Line[]; fits: boolean } {
  const lines: Line[] = [];
  const count = { n: 0 };
  let fits = true;
  // A line break inside *stars* keeps the accent on both lines.
  const marked = value.replace(/\*([^*]+)\*/g, (_, t: string) => t.split("\n").map((q) => `*${q}*`).join("\n"));
  for (const raw of marked.split("\n")) {
    let cur: Line = { parts: [], width: 0 };
    for (const g of pieces(raw.trim(), s, size, count)) {
      const w = piece(x, g, 0, 0, false);
      if (w > max) fits = false;
      if (cur.width + w > max && cur.parts.length && g.text.trim()) {
        while (cur.parts.length && !cur.parts.at(-1)!.text.trim()) { const last = cur.parts.pop()!; cur.width -= piece(x, last, 0, 0, false); }
        lines.push(cur);
        cur = { parts: [], width: 0 };
      }
      if (!cur.parts.length && !g.text.trim()) continue;
      cur.parts.push(g);
      cur.width += w;
    }
    lines.push(cur);
  }
  return { lines: lines.filter((l, i) => l.parts.length || i < lines.length - 1), fits };
}

async function head(value: string, w: number, s: HeadStyle, assets: string): Promise<{ c: HTMLCanvasElement; w: number; h: number }> {
  await Promise.all([loadFont(s.font, assets), ...(s.accent?.font ? [loadFont(s.accent.font, assets)] : [])]);
  const { x: m } = board(10, 10);
  const squeeze = s.squeeze ?? 1;
  const tilt = ((s.tilt ?? 0) * Math.PI) / 180;
  const max = (w - Math.abs(Math.sin(tilt)) * 40) / squeeze;
  if (s.over) {
    // "WEBSITE *check*": the second word stands small on the lower edge of the first.
    const small = /\*([^*]+)\*/.exec(value)?.[1]?.trim() ?? "";
    const big = value.replace(/\*[^*]*\*/g, "").trim() || small;
    let size = s.size;
    const g = (): Glyphs => ({ text: big, font: s.font, size, color: s.color, track: s.track ?? 0, mixed: true, accent: false });
    while (size > 24 && piece(m, g(), 0, 0, false) > w - 4) size -= 2;
    const k = size / s.size;
    const over = s.over.size * k;
    const h = Math.ceil(size * 0.86 + (small ? over * 0.8 : over * 0.1));
    const { c, x } = board(w, h);
    const bw = piece(x, g(), 0, 0, false);
    piece(x, g(), (w - bw) / 2, size * 0.8, true);
    if (small) {
      const sg: Glyphs = { text: small, font: s.font, size: over, color: s.color, track: -0.05, mixed: false, accent: true };
      const sw = piece(x, sg, 0, 0, false);
      piece(x, sg, (w - bw) / 2 + bw * 0.53 - sw / 2, size * 0.8 + over * 0.55, true, s.over.ground);
    }
    return { c, w, h };
  }
  let size = s.size;
  let laid = lay(m, value, s, size, max);
  while (size > 16 && (!laid.fits || laid.lines.length > value.split("\n").length + 2)) { size -= 1; laid = lay(m, value, s, size, max); }
  const line = s.line * (size / s.size);
  const script = /Belle/.test(s.font) || /Belle/.test(s.accent?.font ?? "");
  const above = script ? size * 0.16 : size * 0.02;
  const below = script ? size * 0.34 : size * 0.18;
  const slope = Math.abs(Math.sin(tilt)) * w * 0.8;
  const h = Math.ceil(laid.lines.length * line + above + below + slope);
  const { c, x } = board(w, h);
  if (tilt) { x.translate(w / 2, h / 2); x.rotate(tilt); x.translate(-w / 2, -h / 2 + 0); }
  x.scale(squeeze, 1);
  const wide = w / squeeze;
  laid.lines.forEach((l, i) => {
    let at = s.align === "center" ? (wide - l.width) / 2 : (Math.abs(Math.sin(tilt)) * 14) / squeeze;
    // Handwriting: every second line starts a little further right, as in the design.
    if (tilt && s.align !== "center" && i % 2) at += Math.min(size * 0.9, Math.max(0, wide - l.width - at - 4));
    const base = above + slope / 2 + line * i + line * 0.5 + size * 0.31;
    for (const g of l.parts) at += piece(x, g, at, base, true);
  });
  return { c, w, h };
}

function round(x: CanvasRenderingContext2D, l: number, t: number, w: number, h: number, r: number): void { x.beginPath(); x.roundRect(l, t, w, h, r); }
/** Fills a box with a photo without bending it; `top` moves the part that is shown (0 = top edge). */
function cover(x: CanvasRenderingContext2D, im: HTMLImageElement, l: number, t: number, w: number, h: number, top = 0.5): void {
  const k = Math.max(w / im.naturalWidth, h / im.naturalHeight);
  const sw = w / k, sh = h / k;
  x.drawImage(im, (im.naturalWidth - sw) / 2, (im.naturalHeight - sh) * top, sw, sh, l, t, w, h);
}

async function tags(value: string, a: Extract<Art, { draw: "tags" }>, assets: string): Promise<HTMLCanvasElement> {
  await loadFont("Manrope", assets);
  const im = await loadImage(a.photo);
  const { c, x } = board(a.w, a.h);
  x.fillStyle = "#FEFBF4"; x.fillRect(0, 0, a.w, a.h);
  const pw = 320;
  x.save(); round(x, (a.w - pw) / 2, 0, pw, a.h, 24); x.clip(); cover(x, im, (a.w - pw) / 2, 0, pw, a.h, 0.3); x.restore();
  const [first = "", second = ""] = value.split("\n").map((l) => l.trim());
  const label = (t: string, side: "l" | "r", y: number, deg: number) => {
    if (!t) return;
    x.save(); setFont(x, "Manrope", 16.5, 500); x.letterSpacing = "-0.5px";
    const w = x.measureText(t).width + 42;
    x.translate(side === "l" ? w / 2 + 3 : a.w - w / 2 - 3, y); x.rotate((deg * Math.PI) / 180);
    round(x, -w / 2, -20, w, 40, 20); x.fillStyle = "#5C67FF"; x.fill(); x.fillStyle = "#FFFFFF"; x.fillText(t, -w / 2 + 21, 6); x.restore();
  };
  label(first, "l", 34, -10);
  label(second, "r", 236, 5);
  return c;
}

async function phone(value: string, a: Extract<Art, { draw: "phone" }>, assets: string): Promise<HTMLCanvasElement> {
  await loadFont("La Belle Aurore", assets);
  const im = await loadImage(a.photo);
  const { c, x } = board(a.w, a.h);
  x.fillStyle = "#FFFDF6"; x.fillRect(0, 0, a.w, a.h);
  const w = 146, h = 300;
  x.save(); x.translate(a.w / 2 + 3, a.h / 2 - 4); x.rotate((-6 * Math.PI) / 180);
  x.shadowColor = "rgba(40,20,30,.30)"; x.shadowBlur = 16; x.shadowOffsetY = 7;
  round(x, -w / 2, -h / 2, w, h, 24); x.fillStyle = "#17171A"; x.fill(); x.shadowColor = "transparent";
  x.lineWidth = 1.6; x.strokeStyle = "#5D5F66"; x.stroke();
  x.save(); round(x, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 18); x.clip(); x.fillStyle = "#fff"; x.fillRect(-w / 2, -h / 2, w, h); cover(x, im, -w / 2 + 6, -h / 2 + 6, w - 12, h - 12, 0); x.restore();
  round(x, -26, -h / 2 + 4, 52, 13, 7); x.fillStyle = "#17171A"; x.fill();
  x.restore();
  // Stickers of the design: a camera above, a green label below.
  const cam = await loadImage(`${assets}/lit-templates/two/st-camera.png`);
  x.drawImage(cam, 4, 2, 70, 53);
  const words = value.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 2);
  if (words.length) {
    x.save(); x.translate(47, a.h - 52); x.rotate((-7 * Math.PI) / 180); setFont(x, "La Belle Aurore", 25); x.lineJoin = "round";
    const put = (stroke: boolean) => words.forEach((t, i) => { const at = -x.measureText(t).width / 2 + (i ? 8 : -6); if (stroke) x.strokeText(t, at, i * 20); else x.fillText(t, at, i * 20); });
    x.strokeStyle = "#D4EC70"; x.lineWidth = 15; put(true); x.fillStyle = "#D4EC70"; put(false); x.fillStyle = "#111"; put(false); x.restore();
  }
  return c;
}

function wrap(x: CanvasRenderingContext2D, text: string, max: number, lines: number): string[] {
  const out: string[] = [];
  let cur = "";
  for (const w of text.split(/\s+/)) {
    if (cur && x.measureText(`${cur} ${w}`).width > max) { out.push(cur); cur = w; } else cur = cur ? `${cur} ${w}` : w;
  }
  if (cur) out.push(cur);
  return out.slice(0, lines);
}
async function cards(value: string, a: Extract<Art, { draw: "cards" }>, assets: string): Promise<HTMLCanvasElement> {
  const notes = a.look === "notes";
  await Promise.all(notes ? [loadFont("Instrument Serif Italic", assets)] : [loadFont("Poppins", assets)]);
  const { c, x } = board(a.w, a.h);
  const rows = value.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, a.cards.length);
  const step = a.w / Math.max(rows.length, 1);
  const w = notes ? Math.min(138, step - 8) : Math.min(116, step - 18), h = notes ? 104 : 92;
  await Promise.all(rows.map(async (r, i) => {
    const card: Card = a.cards[i];
    const icon = card.icon ? await loadImage(`${assets}/${card.icon}`) : null;
    x.save(); x.translate(step * (i + 0.5), a.h / 2 + (notes ? (i % 2 ? 3 : -2) : i % 2 ? 14 : -12)); x.rotate((card.tilt * Math.PI) / 180);
    x.shadowColor = "rgba(40,20,20,.14)"; x.shadowBlur = 7; x.shadowOffsetY = 2; round(x, -w / 2, -h / 2, w, h, 9); x.fillStyle = card.fill; x.fill(); x.shadowColor = "transparent";
    x.fillStyle = card.ink; x.textAlign = "center";
    if (notes) {
      if (icon) x.drawImage(icon, -16, -h / 2 + 11, 32, (32 * icon.naturalHeight) / icon.naturalWidth);
      setFont(x, "Instrument Serif Italic", 14.5);
      const ls = wrap(x, r, w - 18, 3);
      ls.forEach((t, n) => x.fillText(t, 0, 20 + n * 14.5 - (ls.length - 2) * 5));
    } else {
      const [big = "", small = ""] = r.split("|").map((t) => t.trim());
      setFont(x, "Poppins", 21); x.fillText(big, 0, -13);
      setFont(x, "Poppins", 10.5);
      wrap(x, small, w - 16, 3).forEach((t, n) => x.fillText(t, 0, 6 + n * 13.5));
    }
    x.restore();
  }));
  return c;
}

/** Draws one slot. `assets` is the folder with fonts and art, without a slash at the end. */
export async function drawSlot(slot: Slot, assets: string): Promise<{ blob: Blob; w: number; h: number } | null> {
  const a = slot.art;
  if (!a || !slot.value.trim()) return null;
  if (a.draw === "head") {
    const r = await head(slot.value, a.w, a.style, assets);
    return { blob: await toBlob(r.c), w: r.w, h: r.h };
  }
  const c = a.draw === "tags" ? await tags(slot.value, a, assets) : a.draw === "phone" ? await phone(slot.value, a, assets) : await cards(slot.value, a, assets);
  // A photo without see-through parts is much smaller as JPEG.
  return { blob: await toBlob(c, a.draw !== "cards"), w: a.w, h: a.h };
}
/** The same words in the same design always give the same name, so every picture is stored only once. */
export async function slotKey(slot: Slot): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify([slot.value, slot.art, "1"]));
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", bytes))].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
}
/** A chosen photo, cut to the size of its place. */
export async function fitPhoto(file: Blob, w: number, h: number): Promise<{ blob: Blob; w: number; h: number }> {
  const url = URL.createObjectURL(file);
  try {
    const im = await loadImage(url);
    const { c, x } = board(w, h);
    x.fillStyle = "#fff"; x.fillRect(0, 0, w, h);
    cover(x, im, 0, 0, w, h, 0.3);
    return { blob: await toBlob(c, true), w, h };
  } finally {
    images.delete(url);
    URL.revokeObjectURL(url);
  }
}
export type { Picture };
