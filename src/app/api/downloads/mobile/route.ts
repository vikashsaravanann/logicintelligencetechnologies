import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const RELEASE_BASE =
  "https://github.com/vikashsaravanann/logicintelligencetechnologies/releases/download/mobile-latest";

const TARGETS = {
  "android-apk": `${RELEASE_BASE}/Logic-Super-Intelligence-Android.apk`,
  "android-aab": `${RELEASE_BASE}/Logic-Super-Intelligence-Android.aab`,
  "ios-ipa": `${RELEASE_BASE}/Logic-Super-Intelligence-iOS-Unsigned.ipa`,
} as const;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const platform = (url.searchParams.get("platform") || "android-apk").toLowerCase();

  if (platform === "ios-profile" || platform === "ios-mobileconfig") {
    return NextResponse.redirect(new URL("/api/downloads/ios-profile", url.origin), { status: 302 });
  }

  const target = TARGETS[platform as keyof typeof TARGETS] ?? TARGETS["android-apk"];

  try {
    const check = await fetch(target, { method: "HEAD", redirect: "follow", cache: "no-store" });
    if (check.ok || check.status === 302) {
      return NextResponse.redirect(target, { status: 302 });
    }
  } catch {
    /* fallback below */
  }

  // Fallback to GitHub latest mobile release page if binary is still publishing
  return NextResponse.redirect(
    "https://github.com/vikashsaravanann/logicintelligencetechnologies/releases/tag/mobile-latest",
    { status: 302 },
  );
}
