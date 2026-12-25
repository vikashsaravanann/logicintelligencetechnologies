import { NextResponse } from "next/server";
import { z } from "zod";
import { isRouteCallerSuperAdmin } from "@/lib/auth/is-super-admin";
import { getSignedInUser } from "@/lib/logic/server";
import { getAiKillSwitchStatus, setAiKillSwitchStatus } from "@/lib/governance/kill-switch";

export const runtime = "nodejs";

const Body = z.object({
  enabled: z.boolean(),
  reason: z.string().trim().max(400).optional(),
});

export async function GET() {
  if (!(await isRouteCallerSuperAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const status = await getAiKillSwitchStatus();
  return NextResponse.json(status, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!(await isRouteCallerSuperAdmin())) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 422 });
  }

  try {
    const next = await setAiKillSwitchStatus({
      enabled: parsed.data.enabled,
      reason: parsed.data.reason,
      actorUserId: user.id,
      actorEmail: user.email ?? null,
    });
    return NextResponse.json(next, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ error: "The switch could not be saved. Nothing was changed. Please try again." }, { status: 503 });
  }
}
