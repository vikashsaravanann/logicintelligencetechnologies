import { NextResponse } from "next/server";
import { getSignedInUser } from "@/lib/logic/server";
import { loadSettingsBootstrap, type SettingsAuthUser } from "@/lib/logic/settings-bootstrap";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getSignedInUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const bootstrap = await loadSettingsBootstrap(user as unknown as SettingsAuthUser);
  return NextResponse.json(
    { bootstrap },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
