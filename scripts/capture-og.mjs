import { chromium } from "@playwright/test";
import sharp from "sharp";
import fs from "node:fs";
import path from "node:path";

const BASE_URL = (process.env.OG_BASE_URL || "http://localhost:3042").replace(/\/+$/, "");

const ROUTES = [
  { slug: "home", path: "/" },
  { slug: "logic", path: "/logic" },
  { slug: "logicvoice", path: "/logicvoice" },
  { slug: "groundline", path: "/groundline" },
  { slug: "pricing", path: "/pricing" },
  { slug: "downloads", path: "/downloads" },
  { slug: "docs", path: "/docs" },
  { slug: "console", path: "/console" },
  { slug: "about", path: "/about" },
  { slug: "services", path: "/services" },
  { slug: "contact", path: "/contact" },
  { slug: "jobs", path: "/jobs" },
];

async function main() {
  const ogDir = path.resolve("public/og");
  fs.mkdirSync(ogDir, { recursive: true });

  const chromePath = fs.existsSync("/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")
    ? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
    : undefined;

  const browser = await chromium.launch({
    ...(chromePath ? { executablePath: chromePath } : {}),
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 2,
    colorScheme: "light",
  });

  const page = await context.newPage();

  for (const r of ROUTES) {
    const url = `${BASE_URL}${r.path}`;
    console.log(`Capturing ${r.slug} -> ${url}`);
    try {
      await page.goto(url, { waitUntil: "networkidle", timeout: 45000 });
    } catch {
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
    }
    await page.waitForTimeout(2600);

    await page.evaluate(() => {
      document.querySelectorAll("*").forEach((el) => {
        const tag = el.tagName ? el.tagName.toLowerCase() : "";
        if (tag.includes("nextjs") || tag.includes("next-route")) {
          el.remove();
        }
      });
    });

    const rawPng = await page.screenshot({ type: "png" });
    const outJpg = path.join(ogDir, `${r.slug}.jpg`);

    // Resize cleanly to 1200x630 and ensure output < 280 KB
    let quality = 86;
    let jpgBuf = await sharp(rawPng)
      .resize(1200, 630, { fit: "cover" })
      .jpeg({ quality, mozjpeg: true })
      .toBuffer();

    while (jpgBuf.byteLength > 280 * 1024 && quality > 55) {
      quality -= 6;
      jpgBuf = await sharp(rawPng)
        .resize(1200, 630, { fit: "cover" })
        .jpeg({ quality, mozjpeg: true })
        .toBuffer();
    }

    fs.writeFileSync(outJpg, jpgBuf);
    console.log(`  Saved ${outJpg} (${Math.round(jpgBuf.byteLength / 1024)} KB)`);

    if (r.slug === "home") {
      fs.writeFileSync(path.resolve("public/assets/og-banner.jpg"), jpgBuf);
      fs.writeFileSync(path.resolve("public/og-image.jpg"), jpgBuf);
      const hiPng = await sharp(rawPng).resize(1200, 630).png({ compressionLevel: 9 }).toBuffer();
      fs.writeFileSync(path.resolve("public/assets/og-banner.png"), hiPng);
      fs.writeFileSync(path.resolve("public/og-image.png"), hiPng);
    }

    if (r.slug === "logic") {
      fs.writeFileSync(path.resolve("public/assets/logic-og-banner.jpg"), jpgBuf);
      const hiPng = await sharp(rawPng).resize(1200, 630).png({ compressionLevel: 9 }).toBuffer();
      fs.writeFileSync(path.resolve("public/assets/logic-og-banner.png"), hiPng);
    }
  }

  await browser.close();
  console.log("Captured all per-page 1200x630 OG banners under public/og/.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
