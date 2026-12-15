import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { rateLimit } from "@/lib/ai/rate-limit";
import { db, getSignedInUser } from "@/lib/logic/server";
import { PLUGINS } from "@/config/plugins";

export const dynamic = "force-dynamic";

/** Same format as the public support form, e.g. SUP-20261215-7F3A. */
function newTicketRef(): string {
  const d = new Date();
  const ymd = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}`;
  return `SUP-${ymd}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
}

const Body = z.object({ plugin: z.string().max(40), note: z.string().trim().max(1000).optional() });

/** "Request setup" for an integration: opens a support ticket that admin sees in the Support queue. */
export async function POST(request: Request) {
  const user = await getSignedInUser();
  if (!user?.email) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  if (!(await rateLimit(`settings:plugins:${user.id}`, 5, 60 * 60_000))) return NextResponse.json({ error: "Too many requests. Please try later." }, { status: 429 });
  const parsed = Body.safeParse(await request.json().catch(() => null));
  const plugin = parsed.success ? PLUGINS.find((p) => p.id === parsed.data.plugin) : undefined;
  if (!parsed.success || !plugin) return NextResponse.json({ error: "Unknown integration" }, { status: 422 });

  const { data: existing } = await db
    .from("support_tickets").select("ticket_ref").eq("user_id", user.id).eq("source", "plugin_request")
    .ilike("subject", `%${plugin.name}%`).not("status", "in", "(Resolved,Closed)").maybeSingle();
  if (existing) return NextResponse.json({ ok: true, ticketRef: existing.ticket_ref, already: true });

  const ticketRef = newTicketRef();
  const name = (user.user_metadata?.full_name as string | undefined) ?? null;
  const { error } = await db.from("support_tickets").insert({
    user_id: user.id,
    ticket_ref: ticketRef,
    component: "integrations",
    subject: `Integration setup request: ${plugin.name}`,
    message: `${name ?? user.email} asked us to set up the ${plugin.name} integration.${parsed.data.note ? `\n\nNote: ${parsed.data.note}` : ""}`,
    status: "Open",
    requester_name: name,
    requester_email: user.email,
    priority: "Medium",
    source: "plugin_request",
    page_url: "/settings/plugins",
  });
  if (error) return NextResponse.json({ error: "Could not send the request." }, { status: 500 });
  return NextResponse.json({ ok: true, ticketRef });
}
