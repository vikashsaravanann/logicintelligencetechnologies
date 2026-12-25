import { limitByIp } from "@/lib/security/rate-limit-response";
import "server-only";
import { NextRequest, NextResponse } from "next/server";
import { getVerifiedClientUser } from "@/lib/auth/client-auth";
import { z } from "zod";
import { assertClientEngagementAccess } from "@/lib/auth/client-identity";
import { listChangeRequests, createChangeRequest } from "@/lib/client-portal/v4-actions";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const Input = z.object({
  engagementRef: z.string().trim().max(80).default("GENERAL").transform((ref) => ref || "GENERAL"),
  title: z.string().trim().min(1, "Please enter a title.").max(200, "Please use a shorter title."),
  category: z.enum(["scope_expansion", "architecture_change", "integration", "timeline_amendment", "other"]).default("scope_expansion"),
  description: z.string().trim().min(1, "Please describe the change.").max(5000, "Please shorten the description to 5,000 characters."),
  justification: z.string().trim().max(3000).optional(),
  impactSummary: z.string().trim().max(3000).optional(),
});

/** The Super Admin may open every project, so a wrong number has to be recognised on its own. */
const projectExists = async (reference: string) =>
  Boolean(await must(supabaseAdmin.from("client_engagements").select("id").eq("engagement_ref", reference).maybeSingle()));

export async function GET(req: NextRequest) {
  try {
    const client = await getVerifiedClientUser();
    if (!client) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const engagementRef = searchParams.get("ref") || undefined;

    const changeRequests = await listChangeRequests({ clientEmail: client.email, engagementRef });
    return NextResponse.json({
      success: true,
      clientEmail: client.email,
      changeRequests,
    });
  } catch (err) {
    console.error("[api/client/change-requests] GET error:", err);
    return NextResponse.json(
      { success: false, error: "Internal server error fetching change requests" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const limited = await limitByIp(req, "client-change-requests", 20);
  if (limited) return limited;

  try {
    const client = await getVerifiedClientUser();
    if (!client) {
      return NextResponse.json(
        { success: false, error: "Authentication required" },
        { status: 401 }
      );
    }

    const parsed = Input.safeParse(await req.json().catch(() => null));
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message ?? "Please check the form." },
        { status: 400 }
      );
    }
    // A request is only ever filed under a project of the person who sends it.
    const reference = parsed.data.engagementRef;
    if (reference !== "GENERAL" && !((await projectExists(reference)) && (await assertClientEngagementAccess(client.user.id, reference)))) {
      return NextResponse.json(
        { success: false, error: "We could not find this project reference in your account. Please check it or leave the field empty." },
        { status: 400 }
      );
    }

    const open = (await listChangeRequests({ clientEmail: client.email })).find((r) => ["submitted", "under_review"].includes(r.status) && r.engagementRef === reference && r.title.trim().toLowerCase() === parsed.data.title.toLowerCase());
    if (open) {
      return NextResponse.json({ success: false, already: true, error: `You have already sent this change request (${open.rfcRef}). We check it and answer you here.` }, { status: 409 });
    }

    const result = await createChangeRequest({ clientEmail: client.email, ...parsed.data });

    if (!result.ok) {
      return NextResponse.json(
        { success: false, error: result.error || "Failed to create change request" },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      rfcRef: result.rfcRef,
    });
  } catch (err) {
    console.error("[api/client/change-requests] POST error:", err);
    return NextResponse.json(
      { success: false, error: "Internal server error submitting change request" },
      { status: 500 }
    );
  }
}
