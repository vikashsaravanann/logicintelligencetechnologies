import { inBackground } from "@/lib/ops/background";
import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { z } from "zod";
import { db, getSignedInUser } from "@/lib/logic/server";
import { rateLimit } from "@/lib/ai/rate-limit";
import { dispatchUserNotification } from "@/lib/notifications/dispatch";
import { notifyProblemReportLogged } from "@/lib/email/send-ecosystem-email";
import { notifyFounder } from "@/lib/omnichannel/founder";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" };

const CreateReport = z.object({
  category: z.enum(["ui_dark_mode", "ai_response", "voice_speak", "desktop_app", "mcp_cli", "billing", "other"]),
  summary: z.string().trim().min(3).max(160),
  details: z.string().trim().min(10).max(4000),
  screenshot_path: z.string().trim().max(300).nullable().optional(),
  diagnostics: z
    .object({
      route: z.string().max(160).optional(),
      appVersion: z.string().max(32).optional(),
      theme: z.string().max(16).optional(),
      viewport: z.string().max(32).optional(),
      platform: z.string().max(40).optional(),
    })
    .optional()
    .default({}),
});

export async function GET() {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });

  const { data } = await db
    .from("problem_reports")
    .select("id, report_ref, category, summary, details, status, admin_note, created_at, resolved_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(20);

  return NextResponse.json({ reports: data ?? [] }, { headers: noStore });
}

export async function POST(request: Request) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!(await rateLimit(`logic:bug:${user.id}`, 8, 60 * 60_000))) {
    return NextResponse.json({ error: "Please wait before submitting another report." }, { status: 429 });
  }

  const parsed = CreateReport.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid report fields" }, { status: 422 });
  }

  // The same report sent twice, for example after a double click, is stored once.
  const fields = "id, report_ref, category, summary, details, status, created_at";
  const { data: same } = await db.from("problem_reports").select(fields).eq("user_id", user.id).eq("summary", parsed.data.summary).eq("details", parsed.data.details).is("resolved_at", null).limit(1).maybeSingle();
  if (same) return NextResponse.json({ report: same, already: true }, { headers: noStore });

  const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const suffix = randomBytes(2).toString("hex").toUpperCase();
  const report_ref = `LIT-BUG-${dateTag}-${suffix}`;

  const { data, error } = await db
    .from("problem_reports")
    .insert({
      report_ref,
      user_id: user.id,
      reporter_email: user.email ?? null,
      category: parsed.data.category,
      summary: parsed.data.summary,
      details: parsed.data.details,
      screenshot_path: parsed.data.screenshot_path ?? null,
      diagnostics: parsed.data.diagnostics,
    })
    .select(fields)
    .single();

  if (error || !data) {
    return NextResponse.json({ error: "Could not submit report right now." }, { status: 500 });
  }

  inBackground(() => dispatchUserNotification({
    userId: user.id,
    email: user.email,
    category: "support_updates",
    title: `Problem Report ${report_ref} Received`,
    body: `Our engineering team received "${parsed.data.summary}" and is reviewing it.`,
    href: "/settings/report",
  }));

  const email = user.email;
  if (email) {
    inBackground(() => notifyProblemReportLogged({
      email,
      name: (user.user_metadata?.full_name as string | undefined) ?? null,
      reportRef: report_ref,
      category: parsed.data.category,
      summary: parsed.data.summary,
      hasScreenshot: Boolean(parsed.data.screenshot_path),
    }));
  }

  inBackground(() =>
    notifyFounder({ kind: "client_request", request: "problem", client: user.email ?? "a signed-in user", summary: parsed.data.summary, reference: report_ref }, `problem:${report_ref}`),
  );

  return NextResponse.json({ report: data }, { status: 201, headers: noStore });
}
