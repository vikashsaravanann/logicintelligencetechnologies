import { NextResponse } from "next/server";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { isScheduledCall } from "@/lib/ops/cron-auth";
import { recordFailure } from "@/lib/ops/failure";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

const Results = z.object({
  results: z.array(z.object({ id: z.string().min(3).max(160), state: z.enum(["Still there", "Repaired", "Not clear", "Does not open"]), note: z.string().max(300).default("") })).min(1).max(1000),
});
const answer = (body: Record<string, unknown>, status = 200) => NextResponse.json(body, { status, headers: { "cache-control": "private, no-store" } });

/** What the automatic check needs: the address of each website and where its fault was. Names, emails and phone numbers stay here. */
export async function GET(request: Request) {
  if (!isScheduledCall(request)) return answer({ error: "Unauthorized" }, 401);
  const { data, error } = await supabaseAdmin.from("outreach_leads").select("id, url, probe")
    .eq("archived", false).is("paid_on", null).or("answer.is.null,answer.neq.No").not("probe", "is", null).order("no").limit(2000);
  if (error) { await recordFailure("Automatic check of the Leads Sheet (list)", error); return answer({ error: "The list could not be read." }, 503); }
  return answer({ leads: data });
}

/** Stores the results of the automatic check in one step. */
export async function POST(request: Request) {
  if (!isScheduledCall(request)) return answer({ error: "Unauthorized" }, 401);
  const parsed = Results.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return answer({ error: "The results are not complete." }, 400);
  const { data, error } = await supabaseAdmin.rpc("record_leads_recheck", { results: parsed.data.results });
  if (error) { await recordFailure("Automatic check of the Leads Sheet (results)", error); return answer({ error: "The results could not be stored." }, 503); }
  return answer({ ok: true, stored: data });
}
