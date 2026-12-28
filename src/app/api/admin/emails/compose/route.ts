import { NextResponse } from "next/server";
import { requireCapabilityApi } from "@/lib/auth/session";
import { cancelScheduled, composeSchema, deliverCompose } from "@/lib/email/compose-send";
import { sameOrigin } from "@/lib/security/same-origin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const answer = (message: string, status: number) => NextResponse.json({ ok: false, done: false, newKey: false, message }, { status });
const ipOf = (request: Request) => request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

/** Send, send a test, or send later. */
export async function POST(request: Request) {
  if (!sameOrigin(request)) return answer("Not allowed.", 403);
  const auth = await requireCapabilityApi(request, "emails.send");
  if (!auth.ok) return answer(auth.message, auth.status);
  try {
    const form = await request.formData();
    const parsed = composeSchema.safeParse(JSON.parse(String(form.get("payload") ?? "")));
    if (!parsed.success) return answer("Please check the fields. The message or a line is too long or not correct.", 400);
    const files = form.getAll("files").filter((f): f is File => typeof f !== "string");
    const { status, ...body } = await deliverCompose(parsed.data, files, { userId: auth.session.userId, email: auth.session.email, ip: ipOf(request) });
    return NextResponse.json(body, { status });
  } catch (error) {
    console.error("[admin compose]", error instanceof Error ? error.message : error);
    return answer("Something went wrong. Check the Outbox before you send again.", 500);
  }
}

/** Cancel an email that waits for its time. */
export async function DELETE(request: Request) {
  if (!sameOrigin(request)) return answer("Not allowed.", 403);
  const auth = await requireCapabilityApi(request, "emails.send");
  if (!auth.ok) return answer(auth.message, auth.status);
  const id = new URL(request.url).searchParams.get("id") ?? "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return answer("Unknown email.", 400);
  const done = await cancelScheduled(id, { userId: auth.session.userId, email: auth.session.email, ip: ipOf(request) });
  if (!done) return answer("This email can no longer be cancelled.", 409);
  return NextResponse.json({ ok: true, message: "Cancelled. It will not be sent." });
}
