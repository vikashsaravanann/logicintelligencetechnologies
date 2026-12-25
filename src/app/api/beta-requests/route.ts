import { inBackground } from "@/lib/ops/background";
import { exactIlike } from "@/lib/supabase/exact-ilike";
import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { createServerClient } from "@/lib/supabase/server";
import { requireCapabilityApi } from "@/lib/auth/session";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { notifyBetaAccessApproved, notifyBetaRequestReceived } from "@/lib/email/send-ecosystem-email";
import { notifyFounder } from "@/lib/omnichannel/founder";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONFIRM_MESSAGE = "We have received your beta request. Our team will contact you shortly.";

const PostSchema = z.object({
  featureSlug: z.string().trim().min(1).max(80),
  featureName: z.string().trim().min(1).max(160),
  email: z.string().trim().email("Please enter a valid email address.").max(254).optional(),
  name: z.string().trim().max(120).optional(),
  organization: z.string().trim().max(160).optional(),
  useCase: z.string().trim().max(1000).optional(),
  platform: z.string().trim().max(60).optional(),
  sourcePage: z.string().trim().max(200).optional(),
});

const PatchSchema = z.object({
  id: z.string().uuid(),
  status: z.enum(["requested", "invited", "onboarded", "archived"]),
});

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;

export async function POST(req: Request) {
  if (!(await rateLimit(`beta_req:${clientIp(req)}`, 15, 15 * 60_000))) {
    return NextResponse.json({ ok: false, error: "Too many beta requests right now. Please try again shortly." }, { status: 429 });
  }

  const parsed = PostSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 422 });
  }

  let sessionUser: { id: string; email?: string | null; fullName?: string | null } | null = null;
  try {
    const supabase = await createServerClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user && !user.is_anonymous) {
      sessionUser = {
        id: user.id,
        email: user.email,
        fullName: (user.user_metadata?.full_name as string | undefined) ?? null,
      };
    }
  } catch {
    /* allow anonymous marketing/login page beta signups with email */
  }

  const email = (parsed.data.email || sessionUser?.email || "").trim().toLowerCase();
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "Please enter your email address to request beta access." }, { status: 400 });
  }

  const payload = {
    user_id: sessionUser?.id ?? null,
    feature_slug: parsed.data.featureSlug.toLowerCase(),
    feature_name: parsed.data.featureName,
    email,
    name: parsed.data.name || sessionUser?.fullName || null,
    organization: parsed.data.organization || null,
    use_case: parsed.data.useCase || null,
    platform: parsed.data.platform || null,
    source_page: parsed.data.sourcePage || null,
    updated_at: new Date().toISOString(),
  };

  // Somebody who has already asked is told so. Nothing is sent a second time, and an invitation is not set back.
  const { data: earlier } = await db.from("beta_requests").select("id, status").ilike("email", exactIlike(email)).eq("feature_slug", payload.feature_slug).limit(1).maybeSingle();
  if (earlier && earlier.status !== "archived") {
    const message = earlier.status === "requested"
      ? "You have already asked for this. We write to you as soon as a place is free."
      : "You already have access or an invitation. Please check your emails from us.";
    return NextResponse.json({ ok: true, already: true, message, id: earlier.status === "requested" ? earlier.id : undefined });
  }
  if (earlier) Object.assign(payload, { status: "requested" });

  const { error } = await db.from("beta_requests").upsert(payload, { onConflict: "email,feature_slug" }).select("id").maybeSingle();
  if (error) {
    // Fallback if functional unique index name isn't matched directly by PostgREST
    const { data: existing } = await db
      .from("beta_requests")
      .select("id")
      .ilike("email", exactIlike(email))
      .eq("feature_slug", payload.feature_slug)
      .maybeSingle();
    if (existing?.id) {
      const { error: updateErr } = await db.from("beta_requests").update(payload).eq("id", existing.id);
      if (updateErr) return NextResponse.json({ ok: false, error: "Could not save your beta request. Please try again." }, { status: 500 });
    } else {
      const { error: insertErr } = await db.from("beta_requests").insert(payload);
      if (insertErr) {
        console.error("[beta-requests] insert failed", insertErr.message);
        return NextResponse.json({ ok: false, error: "Could not save your beta request. Please try again." }, { status: 500 });
      }
    }
  }

  inBackground(() => notifyBetaRequestReceived({
    email,
    name: payload.name,
    featureSlug: payload.feature_slug,
    featureName: payload.feature_name,
    platform: payload.platform,
    sourcePage: payload.source_page,
  }));

  inBackground(() =>
    notifyFounder({ kind: "client_request", request: "beta", client: [payload.name, email].filter(Boolean).join(", "), summary: payload.feature_name }, `beta:${payload.feature_slug}:${email}`),
  );

  const { data: saved } = await db.from("beta_requests").select("id").ilike("email", exactIlike(email)).eq("feature_slug", payload.feature_slug).limit(1).maybeSingle();
  return NextResponse.json({ ok: true, message: CONFIRM_MESSAGE, id: saved?.id });
}

export async function GET(req: Request) {
  const auth = await requireCapabilityApi(req, "leads.read");
  if (!auth.ok) return NextResponse.json({ ok: false, error: auth.message }, { status: auth.status });

  const { data, error } = await db
    .from("beta_requests")
    .select("id, feature_slug, feature_name, name, email, organization, use_case, platform, source_page, status, created_at")
    .order("created_at", { ascending: false })
    .limit(500);

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  return NextResponse.json({ ok: true, requests: data ?? [] });
}

export async function PATCH(req: Request) {
  const auth = await requireCapabilityApi(req, "leads.read");
  if (!auth.ok) return NextResponse.json({ ok: false, error: auth.message }, { status: auth.status });

  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ ok: false, error: "Invalid status payload" }, { status: 422 });
  }

  const { data: updatedRow, error } = await db
    .from("beta_requests")
    .update({ status: parsed.data.status, updated_at: new Date().toISOString() })
    .eq("id", parsed.data.id)
    .select("id, email, name, feature_name")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
  }
  if (parsed.data.status === "invited" && updatedRow?.email) {
    inBackground(() => notifyBetaAccessApproved({
      email: updatedRow.email,
      name: updatedRow.name,
      featureName: updatedRow.feature_name || "Logic SI Beta",
      requestId: updatedRow.id,
    }));
  }
  return NextResponse.json({ ok: true });
}
