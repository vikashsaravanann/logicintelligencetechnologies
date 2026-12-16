import "server-only";
import { db } from "@/lib/logic/server";
import { detectOsAndDevice, maskIpAddress } from "./device-info";

export { detectOsAndDevice, maskIpAddress };

/** Records a sign-in event (deduplicated within 15 minutes for the same user + OS/device). */
export async function recordUserLoginEvent(input: {
  userId: string;
  provider?: string | null;
  userAgent?: string | null;
  ip?: string | null;
  city?: string | null;
}) {
  const { osName, deviceLabel, isDesktop, uaShort } = detectOsAndDevice(input.userAgent);
  const since = new Date(Date.now() - 15 * 60_000).toISOString();
  const { data: recent } = await db
    .from("user_login_history")
    .select("id")
    .eq("user_id", input.userId)
    .eq("device_label", deviceLabel)
    .gte("created_at", since)
    .limit(1);

  if (recent && recent.length > 0) return;

  const provRaw = (input.provider || "email_otp").toLowerCase();
  const provider =
    provRaw === "google" || provRaw === "github" || provRaw === "email_otp" || provRaw === "oauth"
      ? provRaw
      : "session";

  await db.from("user_login_history").insert({
    user_id: input.userId,
    provider,
    os_name: osName,
    device_label: deviceLabel,
    masked_ip: maskIpAddress(input.ip),
    city: input.city?.slice(0, 80) ?? null,
    is_desktop: isDesktop,
    user_agent_short: uaShort,
  });
}
