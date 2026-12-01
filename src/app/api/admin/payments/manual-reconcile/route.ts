import { requireAdminApi } from "@/lib/auth/require-admin";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { settlePaymentRequestFromEvidence } from "@/lib/payments/reconcile-documents";
import { verifyMaintenanceOrderAndActivate } from "@/lib/subscriptions/service";

export async function POST(req: Request) {
  const adminCheck = await requireAdminApi(req);
  if (!adminCheck.ok) {
    return Response.json({ error: adminCheck.message }, { status: adminCheck.status });
  }

  try {
    const body = (await req.json()) as {
      evidenceId?: string;
      targetType?: "payment_request" | "maintenance_order";
      targetId?: string;
      attemptId?: string;
      rationale?: string;
    };

    const { evidenceId, targetType, targetId, attemptId, rationale } = body;
    if (!evidenceId || !targetType || !targetId || !rationale || rationale.trim().length < 5) {
      return Response.json(
        { error: "evidenceId, targetType, targetId, and rationale (>= 5 chars) are required." },
        { status: 400 }
      );
    }

    const { data: evidence, error: evErr } = await supabaseAdmin
      .from("payment_evidence")
      .select("*")
      .eq("id", evidenceId)
      .single();

    if (evErr || !evidence) {
      return Response.json({ error: "Payment evidence not found." }, { status: 404 });
    }

    if (evidence.auth_status === "untrusted" || evidence.auth_status === "forged") {
      return Response.json(
        { error: `Blocked: evidence has auth_status '${evidence.auth_status}' and cannot be settled.` },
        { status: 403 }
      );
    }

    if (evidence.reconciliation_state === "matched" && evidence.matched_target_id) {
      return Response.json(
        { error: "Double-spend guard: this bank evidence is already matched to another order." },
        { status: 409 }
      );
    }

    const adminUserId = adminCheck.userId;
    const evPaise = Number(evidence.amount_paise);

    if (targetType === "maintenance_order") {
      await verifyMaintenanceOrderAndActivate({
        orderId: targetId,
        adminUserId,
        bankReconciliationRef: evidence.utr,
        creditedPaise: evPaise,
        notes: `Manual admin evidence match: ${rationale.trim()}`,
      });
    } else if (targetType === "payment_request") {
      if (!attemptId) {
        return Response.json({ error: "attemptId is required for payment_request settlement." }, { status: 400 });
      }
      const res = await settlePaymentRequestFromEvidence({
        paymentRequestId: targetId,
        paymentAttemptId: attemptId,
        utr: evidence.utr,
        verifiedAmountPaise: evPaise,
        adminUserId,
        notes: `Manual admin evidence match: ${rationale.trim()}`,
      });
      if (!res.ok) {
        return Response.json({ error: res.error || "Settlement failed." }, { status: 400 });
      }
    }

    await supabaseAdmin
      .from("payment_attributions")
      .upsert(
        {
          target_type: targetType,
          target_id: targetId,
          evidence_id: evidence.id,
          attribution_method: "admin_bank_record_review",
          verification_source: "admin_manual_evidence_match",
          policy_version: "lit-axis-attribution-v1",
          supporting_evidence: { rationale: rationale.trim(), utr: evidence.utr, adminUserId },
          eligible_for_settlement: true,
        },
        { onConflict: "target_type,target_id" }
      );

    await supabaseAdmin
      .from("payment_evidence")
      .update({
        reconciliation_state: "matched",
        matched_target_type: targetType,
        matched_target_id: targetId,
      })
      .eq("id", evidence.id);

    return Response.json({ ok: true, targetType, targetId, utr: evidence.utr });
  } catch (err) {
    return Response.json(
      { error: err instanceof Error ? err.message : "Manual reconciliation failed." },
      { status: 500 }
    );
  }
}
