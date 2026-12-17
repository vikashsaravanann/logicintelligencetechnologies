import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "public", "email-assets");

await fs.mkdir(path.join(OUT, "logos"), { recursive: true });
await fs.mkdir(path.join(OUT, "template-a"), { recursive: true });
await fs.mkdir(path.join(OUT, "template-b"), { recursive: true });

// 1. Optimize PNG logos cleanly (< 16 KB each)
await sharp(path.join(ROOT, "public/images/logos/email/lit.png"))
  .resize(128, 128, { fit: "cover" })
  .png({ compressionLevel: 9, palette: true })
  .toFile(path.join(OUT, "logos/lit-logo.png"));

await sharp(path.join(ROOT, "public/images/logos/circular/lit-company-uploaded.png"))
  .resize(128, 128, { fit: "cover" })
  .png({ compressionLevel: 9, palette: true })
  .toFile(path.join(OUT, "logos/lit-circle-footer.png"));

await sharp(path.join(ROOT, "public/images/logos/email/logic-voice.png"))
  .resize(128, 128, { fit: "cover" })
  .png({ compressionLevel: 9, palette: true })
  .toFile(path.join(OUT, "logos/logic-si-logo.png"));

// 2. Template A (Pure White + Rounded Soft-Blue/Black @2x PNG assets — ZERO orange)
const starburstSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="120" height="120" viewBox="0 0 120 120">
  <g transform="translate(60 60)" fill="#E0F2FE">
    <rect x="-8" y="-52" width="16" height="104" rx="2"/>
    <rect x="-8" y="-52" width="16" height="104" rx="2" transform="rotate(45)"/>
    <rect x="-8" y="-52" width="16" height="104" rx="2" transform="rotate(90)"/>
    <rect x="-8" y="-52" width="16" height="104" rx="2" transform="rotate(135)"/>
  </g>
</svg>`;
await sharp(Buffer.from(starburstSvg)).png({ compressionLevel: 9 }).toFile(path.join(OUT, "template-a/starburst-yellow.png"));

const curlDividerSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="880" height="36" viewBox="0 0 880 36">
  <path d="M10 20 H380 C395 20 398 8 389 8 C382 8 381 17 389 17" fill="none" stroke="#CBD5E1" stroke-width="2" stroke-linecap="round"/>
  <path d="M870 20 H500 C485 20 482 8 491 8 C498 8 499 17 491 17" fill="none" stroke="#CBD5E1" stroke-width="2" stroke-linecap="round"/>
</svg>`;
await sharp(Buffer.from(curlDividerSvg)).png({ compressionLevel: 9 }).toFile(path.join(OUT, "template-a/curl-divider.png"));

const sparkleCoralSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="44" height="44" viewBox="0 0 44 44">
  <path d="M22 2 C22 14 30 22 42 22 C30 22 22 30 22 42 C22 30 14 22 2 22 C14 22 22 14 22 2 Z" fill="#93C5FD"/>
</svg>`;
await sharp(Buffer.from(sparkleCoralSvg)).png({ compressionLevel: 9 }).toFile(path.join(OUT, "template-a/sparkle-coral.png"));

const menuCircleSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 72 72">
  <circle cx="36" cy="36" r="36" fill="#0A0A0C"/>
  <line x1="22" y1="27" x2="50" y2="27" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/>
  <line x1="22" y1="36" x2="50" y2="36" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/>
  <line x1="22" y1="45" x2="43" y2="45" stroke="#FFFFFF" stroke-width="3.2" stroke-linecap="round"/>
</svg>`;
await sharp(Buffer.from(menuCircleSvg)).png({ compressionLevel: 9 }).toFile(path.join(OUT, "template-a/menu-circle.png"));

// 3. Template B Pure-White Rounded @2x PNG assets (ZERO orange/espresso borders)
const polkaTileSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="96" height="96" viewBox="0 0 96 96">
  <rect width="96" height="96" fill="#F8FAFC"/>
  <circle cx="20" cy="24" r="3.5" fill="#DBEAFE"/>
  <circle cx="68" cy="72" r="3.5" fill="#FCE7F3"/>
</svg>`;
await sharp(Buffer.from(polkaTileSvg)).png({ compressionLevel: 9 }).toFile(path.join(OUT, "template-b/polka-tile.png"));

const scallops = Array.from({ length: 18 }, (_, i) => {
  const cx = i * 33.33 + 16.66;
  return `<circle cx="${cx.toFixed(1)}" cy="22" r="17.5" fill="#FFFFFF"/>`;
}).join("");
const scallopSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="30" viewBox="0 0 600 30">
  <rect width="600" height="30" fill="#F8FAFC"/>
  <rect y="18" width="600" height="12" fill="#FFFFFF"/>
  ${scallops}
</svg>`;
await sharp(Buffer.from(scallopSvg)).png({ compressionLevel: 9 }).toFile(path.join(OUT, "template-b/scallop-divider.png"));

const espressoStripeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 48 48">
  <rect width="48" height="48" fill="#FFFFFF"/>
</svg>`;
await sharp(Buffer.from(espressoStripeSvg)).png({ compressionLevel: 9 }).toFile(path.join(OUT, "template-b/espresso-stripe.png"));

// 4. Optimize editorial artwork shots (re-uses updated modern artwork — never overwrites with founder portraits)
const photos = [
  ["public/email-assets/template-a/hero-workspace.jpg", "public/images/email/hero-team.jpg", 960, 620],
  ["public/email-assets/template-a/card-build.jpg", "public/images/email/hero-website.jpg", 960, 620],
  ["public/email-assets/template-a/card-ai.jpg", "public/images/email/hero-services.jpg", 960, 620],
  ["public/email-assets/template-a/closing-desk.jpg", "public/images/email/hero-pricing.jpg", 960, 620],
  ["public/email-assets/template-b/hero-portrait.jpg", "public/images/email/hero-csc-agreement.jpg", 960, 620],
  ["public/email-assets/template-b/strip-3.jpg", "public/images/email/hero-documents.jpg", 960, 620],
];

for (const [srcRel, destRel, w, h] of photos) {
  await sharp(path.join(ROOT, srcRel))
    .resize(w, h, { fit: "cover", position: "attention" })
    .jpeg({ quality: 84, mozjpeg: true })
    .toFile(path.join(ROOT, destRel));
}

console.log("Generated dual-template logos, decorative PNGs, and optimized editorial photography under public/email-assets/");
