import { NextResponse } from "next/server";
import { z } from "zod";
import { recordAdminAction } from "@/lib/admin/audit";
import { BinRefused, binCancel, binCheck, binDelete, binForEver, binRestore } from "@/lib/admin/bin";
import { BIN_KIND_LIST, validBinId } from "@/lib/admin/bin-rules";
import { requireCapabilityApi } from "@/lib/auth/session";
import { recordFailure } from "@/lib/ops/failure";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const Thing = z.object({ kind: z.enum(BIN_KIND_LIST), id: z.string().max(160) }).refine((t) => validBinId(t.kind, t.id));
const Body = z.union([
  z.object({ do: z.literal("delete"), test: z.boolean().optional() }).and(Thing),
  z.object({ do: z.literal("cancel") }).and(Thing),
  // Here the id is the number of the entry in the bin.
  z.object({ do: z.enum(["restore", "forever"]), kind: z.enum(BIN_KIND_LIST), id: z.string().uuid() }),
]);
const no = (status: number, error: string) => NextResponse.json({ ok: false, error }, { status });
const LOAD_AGAIN = "Please load the page again.", LATER = "This did not work just now. Nothing was changed. Please try again in a minute.";

async function superAdmin(request: Request) {
  const auth = await requireCapabilityApi(request, "approvals.decide");
  if (!auth.ok) return auth;
  return auth.session.role === "super_admin" ? auth : ({ ok: false, status: 403, message: "Only the Super Admin can do this." } as const);
}

/** What the question on the screen needs to know. Changes nothing. */
export async function GET(request: Request) {
  const auth = await superAdmin(request);
  if (!auth.ok) return no(auth.status, auth.message);
  const url = new URL(request.url), parsed = Thing.safeParse({ kind: url.searchParams.get("kind"), id: url.searchParams.get("id") });
  if (!parsed.success) return no(400, LOAD_AGAIN);
  try {
    return NextResponse.json({ ok: true, check: await binCheck(parsed.data.kind, parsed.data.id) });
  } catch (e) {
    if (e instanceof BinRefused) return no(409, e.message);
    await recordFailure("bin: check", e);
    return no(503, LATER);
  }
}

export async function POST(request: Request) {
  const auth = await superAdmin(request);
  if (!auth.ok) return no(auth.status, auth.message);
  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return no(400, LOAD_AGAIN);
  const body = parsed.data, test = body.do === "delete" && body.test === true, { session } = auth;
  const record = (outcome: "succeeded" | "failed" | "denied", metadata: Record<string, unknown> = {}) =>
    recordAdminAction({ actor: { userId: session.userId, email: session.email, role: session.role }, action: test ? "bin.delete_test" : `bin.${body.do}`, capability: "approvals.decide", target: { type: body.kind, id: body.id }, outcome, metadata: { ...metadata, ...(test ? { only_a_test: true } : {}) }, request });
  try {
    if (body.do === "delete") {
      const { bin, ref, title, filesLeft } = await binDelete(body.kind, body.id, session.email ?? "Super Admin", test);
      await record("succeeded", { ref, ...(filesLeft ? { files_left: filesLeft } : {}) });
      return NextResponse.json({ ok: true, bin, title, filesLeft });
    }
    if (body.do === "cancel") {
      const { ref, title, money } = await binCancel(body.kind, body.id);
      await record("succeeded", { ref, money });
      return NextResponse.json({ ok: true, title, money });
    }
    if (body.do === "restore") {
      const title = await binRestore(body.id);
      await record("succeeded");
      return NextResponse.json({ ok: true, title });
    }
    const { ref } = await binForEver(body.id);
    await record("succeeded", { ref });
    return NextResponse.json({ ok: true });
  } catch (e) {
    if (e instanceof BinRefused) {
      await record("denied", { reason: e.message });
      return no(409, e.message);
    }
    await record("failed");
    await recordFailure(`bin: ${body.do}`, e);
    return no(503, LATER);
  }
}
