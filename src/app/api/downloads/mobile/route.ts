import { inBackground } from "@/lib/ops/background";
import { NextResponse } from "next/server";
import { getSignedInUser } from "@/lib/logic/server";
import { notifyMobileDownloadByUser } from "@/lib/email/send-ecosystem-email";

export const runtime = "nodejs";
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
  const devicePlatform = platform === "ios-ipa" ? "iOS (.mobileconfig Profile)" : "Android (.apk)";

  inBackground(() => getSignedInUser()
    .then((u) =>
      u?.email
        ? notifyMobileDownloadByUser({
            userId: u.id,
            email: u.email,
            fullName: (u.user_metadata?.full_name as string | undefined) ?? null,
            devicePlatform,
          })
        : undefined
    ));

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
