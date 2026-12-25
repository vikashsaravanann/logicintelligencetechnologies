import { NextRequest, NextResponse } from "next/server";
import { getStaffSession } from "@/lib/auth/session";
import { createQuotationTechnicalDraft } from "@/lib/quotations/technical-drafts";
import type { StaffRole } from "@/config/roles";
import { sendWorkToFounder } from "@/lib/staff/work";
import { STAFF_WORK } from "@/lib/staff/work-status";
import { mayUseModule } from "@/lib/workspaces/modules";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const session = await getStaffSession();
    if (!session) return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });

    if (!(await mayUseModule(session, STAFF_WORK.draft.module))) {
      return NextResponse.json({ error: "This module is not part of your workspace. Please ask the founder to add it." }, { status: 403 });
    }

    const body = await req.json().catch(() => ({}));
    const result = await createQuotationTechnicalDraft({
      actorUserId: session.userId,
      actorEmail: session.email,
      actorRole: session.role as StaffRole,
      moduleGranted: true,
      engagementId: typeof body.engagementId === "string" ? body.engagementId : null,
      clientId: typeof body.clientId === "string" ? body.clientId : null,
      rawPayload: body,
    });

    if (!result.ok) {
      return NextResponse.json(
        { error: result.message, forbiddenFields: result.forbiddenFields },
        { status: result.status }
      );
    }
    try {
      await sendWorkToFounder("draft", result.draft.id, session);
    } catch (err) {
      console.error("[staff/quotations] saved but not sent:", err instanceof Error ? err.message : err);
      return NextResponse.json({ error: "It was saved, but it could not be sent to the founder. Please tell him the number " + result.draft.draft_number + "." }, { status: 503 });
    }
    return NextResponse.json({ success: true, draft: result.draft }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "CREATE_FAILED";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
