import { NextResponse } from "next/server";
import { z } from "zod";
import { db, getSignedInUser, loadSettings } from "@/lib/logic/server";
import { LOGIC_AI } from "@/config/logic-ai";

export const dynamic = "force-dynamic";

const Patch = z
  .object({
    language: z.enum(["en", "ta", "hi"]),
    save_history: z.boolean(),
    appearance: z.object({ textSize: z.enum(["sm", "md", "lg"]), density: z.enum(["comfortable", "compact"]), reduceMotion: z.boolean() }).partial(),
    ai_profile: z
      .object({ callMe: z.string().trim().max(60), role: z.string().trim().max(300), instructions: z.string().trim().max(LOGIC_AI.customInstructionsMax) })
      .partial(),
    capabilities: z
      .object({
        companyKnowledge: z.boolean(),
        morningBrief: z.boolean(),
        tables: z.boolean(),
        codeBlocks: z.boolean(),
        deepResearch: z.boolean(),
        canvas: z.boolean(),
        guidedLearning: z.boolean(),
        documentExport: z.boolean(),
        visionAnalysis: z.boolean(),
      })
      .partial(),
    notifications: z.object({ productUpdates: z.boolean(), supportUpdates: z.boolean(), weeklySummary: z.boolean() }).partial(),
    wellbeing: z
      .object({
        dailyLimit: z.number().int().min(1).max(500).nullable(),
        breakReminderMinutes: z.number().int().min(10).max(240).nullable(),
        windDownEnabled: z.boolean(),
        windDownHour: z.number().int().min(18).max(23),
      })
      .partial(),
    code_prefs: z
      .object({
        languages: z.string().trim().max(120),
        depth: z.enum(["brief", "standard", "detailed"]),
        comments: z.boolean(),
        wordWrap: z.boolean(),
        lineNumbers: z.boolean(),
        autoReviewChecks: z.boolean(),
      })
      .partial(),
  })
  .partial()
  .strict();

const noStore = { "Cache-Control": "private, no-store" };

export async function GET() {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const settings = await loadSettings(user.id).catch(() => null);
  if (!settings) return NextResponse.json({ error: "Your settings could not be loaded. Please try again." }, { status: 503 });
  return NextResponse.json({ settings }, { headers: noStore });
}

/** Partial update: nested objects are merged with what is already saved. */
export async function PATCH(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const parsed = Patch.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid settings" }, { status: 422 });

  // Everything is saved together, so without the present settings nothing may be saved: the others would be reset.
  const current = await loadSettings(user.id).catch(() => null);
  if (!current) return NextResponse.json({ error: "Your settings could not be loaded. Nothing was changed. Please try again." }, { status: 503 });
  const p = parsed.data;
  const next = {
    user_id: user.id,
    language: p.language ?? current.language,
    save_history: p.save_history ?? current.save_history,
    appearance: { ...current.appearance, ...p.appearance },
    ai_profile: { ...current.ai_profile, ...p.ai_profile },
    capabilities: { ...current.capabilities, ...p.capabilities },
    notifications: { ...current.notifications, ...p.notifications },
    wellbeing: { ...current.wellbeing, ...p.wellbeing },
    code_prefs: { ...current.code_prefs, ...p.code_prefs },
    updated_at: new Date().toISOString(),
  };
  const { error } = await db.from("user_settings").upsert(next, { onConflict: "user_id" });
  if (error) return NextResponse.json({ error: "Could not save settings" }, { status: 500 });

  // "Product updates" is the newsletter subscription.
  if (p.notifications?.productUpdates !== undefined && user.email) {
    const email = user.email.toLowerCase();
    let subscription: { error: unknown };
    if (p.notifications.productUpdates) {
      const now = new Date().toISOString();
      subscription = await db.from("newsletter_subscribers").upsert(
        { email, subscribed_at: now, unsubscribed_at: null, consent_source: "settings", consent_page: "/settings/notifications", double_opt_in_status: "confirmed", confirmed_at: now, updated_at: now },
        { onConflict: "email" },
      );
    } else {
      subscription = await db.from("newsletter_subscribers").update({ unsubscribed_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("email", email);
    }
    if (subscription.error) return NextResponse.json({ error: "Your newsletter choice could not be saved. Please try again." }, { status: 503 });
  }
  const { user_id: _u, updated_at: _t, ...settings } = next;
  return NextResponse.json({ settings }, { headers: noStore });
}
