import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const ASSET_BY_PLATFORM: Record<string, { filename: string; url: string }> = {
  macos: {
    filename: "Logic-Super-Intelligence-macOS-Universal.dmg",
    url: "https://github.com/vikashsaravanann/logicintelligencetechnologies/releases/download/desktop-latest/Logic-Super-Intelligence-macOS-Universal.dmg",
  },
  windows: {
    filename: "Logic-Super-Intelligence-Windows-Setup.exe",
    url: "https://github.com/vikashsaravanann/logicintelligencetechnologies/releases/download/desktop-latest/Logic-Super-Intelligence-Windows-Setup.exe",
  },
  "windows-msi": {
    filename: "Logic-Super-Intelligence-Windows.msi",
    url: "https://github.com/vikashsaravanann/logicintelligencetechnologies/releases/download/desktop-latest/Logic-Super-Intelligence-Windows.msi",
  },
};

/**
 * First-party installer delivery endpoint (`/api/downloads/desktop?platform=macos|windows`).
 * Resolves the signed CDN binary location cleanly without exposing repository URLs on marketing pages.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const rawPlatform = (url.searchParams.get("platform") || "macos").toLowerCase();
  const asset = ASSET_BY_PLATFORM[rawPlatform] ?? ASSET_BY_PLATFORM.macos;

  try {
    const head = await fetch(asset.url, { method: "HEAD", redirect: "manual" });
    const cdnLocation = head.headers.get("location");
    if (head.status >= 300 && head.status < 400 && cdnLocation) {
      return NextResponse.redirect(cdnLocation, {
        status: 302,
        headers: { "Cache-Control": "no-store" },
      });
    }
    if (head.ok) {
      return NextResponse.redirect(asset.url, {
        status: 302,
        headers: { "Cache-Control": "no-store" },
      });
    }
  } catch {
    /* fallback cleanly below */
  }

  return NextResponse.redirect(new URL(`/downloads?platform=${encodeURIComponent(rawPlatform)}&pending=1`, req.url), {
    status: 302,
  });
}
