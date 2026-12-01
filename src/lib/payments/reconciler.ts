import "server-only";
import { randomUUID } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { parseAxisCreditAlert, type RawEmailInput } from "./axis-parser";
import { fetchMessagesById, fetchRecentBankAlerts } from "./imap-client";
import { getApprovedDkimDomains, isAutoConfirmPaymentEnabled } from "./watcher-config";
import { resolveSystemSuperAdminId, settlePaymentRequestFromEvidence } from "./reconcile-documents";
import { verifyMaintenanceOrderAndActivate } from "@/lib/subscriptions/service";

export interface ReconciliationSummary {
  ok: boolean;
  leaseAcquired: boolean;
  messagesFetched: number;
  evidenceRecorded: number;
  evidenceReverified: number;
  ordersMatched: number;
  ambiguousCredits: number;
  errors: string[];
}

export const STRANDED_ALLOWLIST_REASON = "No approved Axis Bank DKIM signing domain is configured";
const STRANDED_REVERIFY_LIMIT = 20;

export async function reverifyStrandedEvidence(): Promise<{ reverified: number; errors: string[] }> {
  const allowlist = getApprovedDkimDomains();
  if (allowlist.length === 0) return { reverified: 0, errors: [] };

  const { data: stranded, error: queryError } = await supabaseAdmin
    .from("payment_evidence")
    .select("id, utr, message_id, auth_details")
    .eq("auth_status", "needs_review")
    .eq("reconciliation_state", "ignored")
    .limit(STRANDED_REVERIFY_LIMIT);

  if (queryError) return { reverified: 0, errors: [queryError.message] };

  const rows = (stranded ?? []).filter((row) => {
    const reasons = (row.auth_details as { reasons?: unknown } | null)?.reasons;
    return Array.isArray(reasons) && reasons.includes(STRANDED_ALLOWLIST_REASON) && typeof row.message_id === "string" && row.message_id.length > 0;
  });
  if (rows.length === 0) return { reverified: 0, errors: [] };

  const { messages, errors } = await fetchMessagesById(
    rows.map((r) => r.message_id as string),
    { maxMessages: STRANDED_REVERIFY_LIMIT }
  );
  const byMessageId = new Map(messages.map((m) => [m.messageId, m]));

  let reverified = 0;
  for (const row of rows) {
    const email = byMessageId.get(row.message_id as string);
    if (!email) continue;
    const parsed = parseAxisCreditAlert(email);
    if (!parsed || parsed.utr !== row.utr || parsed.messageId !== row.message_id) {
      errors.push(`Re-verification mismatch for evidence ${row.id}`);
      continue;
    }
    const { error: updateError } = await supabaseAdmin
      .from("payment_evidence")
      .update({
        auth_status: parsed.auth.status,
        auth_details: {
          dkim: parsed.auth.dkimPass,
          spf: parsed.auth.spfPass,
          reasons: parsed.auth.reasons,
          details: parsed.auth.details,
        },
        reconciliation_state: parsed.isEligibleForAutoReconcile ? "unmatched" : "ignored",
      })
      .eq("id", row.id);

    if (updateError) errors.push(updateError.message);
    else reverified++;
  }
  return { reverified, errors };
}

export async function processReconciliationBatch(emails: RawEmailInput[]): Promise<{
  evidenceRecorded: number;
  evidenceReverified: number;
  ordersMatched: number;
  ambiguousCredits: number;
  errors: string[];
}> {
  let evidenceRecorded = 0;
  let evidenceReverified = 0;
  let ordersMatched = 0;
  const ambiguousCredits = 0;
  const errors: string[] = [];

  try {
    const catchUp = await reverifyStrandedEvidence();
    evidenceReverified = catchUp.reverified;
    errors.push(...catchUp.errors);
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
  }

  for (const email of emails) {
    let workerMessageId: string | null = null;
    try {
      if (email.imapUid && email.imapUidValidity !== undefined && email.imapMailbox) {
        const { data: workerMessage, error: wmErr } = await supabaseAdmin
          .from("payment_worker_messages")
          .upsert(
            {
              mailbox_name: email.imapMailbox,
              uid_validity: email.imapUidValidity,
              imap_uid: email.imapUid,
              message_id: email.messageId || null,
              status: "parsing",
              updated_at: new Date().toISOString(),
              last_error: null,
            },
            { onConflict: "mailbox_name,uid_validity,imap_uid" }
          )
          .select("id")
          .single();
        if (wmErr || !workerMessage) throw new Error(`Failed IMAP worker state upsert UID ${email.imapUid}`);
        workerMessageId = workerMessage.id;
      }

      const parsed = parseAxisCreditAlert(email);
      if (!parsed) {
        if (workerMessageId) {
          await supabaseAdmin
            .from("payment_worker_messages")
            .update({ status: "skipped", processed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
            .eq("id", workerMessageId);
        }
        continue;
      }

      const { data: existing } = await supabaseAdmin
        .from("payment_evidence")
        .select("id")
        .or(`utr.eq.${parsed.utr},message_id.eq.${parsed.messageId}`)
        .maybeSingle();

      if (existing) {
        if (workerMessageId) {
          await supabaseAdmin
            .from("payment_worker_messages")
            .update({ status: "duplicate", evidence_id: existing.id, processed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
            .eq("id", workerMessageId);
        }
        continue;
      }

      const { data: insertedEvidence, error: insertError } = await supabaseAdmin
        .from("payment_evidence")
        .insert({
          bank: parsed.bank,
          direction: parsed.direction,
          currency: parsed.currency,
          amount_paise: parsed.amountPaise,
          receiving_account_suffix: parsed.receivingAccountSuffix,
          utr: parsed.utr,
          transaction_time: parsed.transactionTime || new Date().toISOString(),
          transaction_info_raw: parsed.transactionInfoRaw,
          payer_name: parsed.payerName || null,
          sender_email: parsed.sender,
          message_id: parsed.messageId,
          subject: parsed.subject,
          auth_status: parsed.auth.status,
          auth_details: {
            dkim: parsed.auth.dkimPass,
            spf: parsed.auth.spfPass,
            reasons: parsed.auth.reasons,
            details: parsed.auth.details,
          },
          reconciliation_state: parsed.isEligibleForAutoReconcile ? "unmatched" : "ignored",
        })
        .select("*")
        .single();

      if (insertError || !insertedEvidence) {
        throw new Error(`Failed inserting evidence UTR ${parsed.utr}: ${insertError?.message}`);
      }
      evidenceRecorded++;

      if (workerMessageId) {
        await supabaseAdmin
          .from("payment_worker_messages")
          .update({ status: "processed", evidence_id: insertedEvidence.id, processed_at: new Date().toISOString(), updated_at: new Date().toISOString() })
          .eq("id", workerMessageId);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      errors.push(msg);
      if (workerMessageId) {
        await supabaseAdmin
          .from("payment_worker_messages")
          .update({ status: "failed", last_error: msg.slice(0, 500), updated_at: new Date().toISOString() })
          .eq("id", workerMessageId);
      }
    }
  }

  // Query authenticated, unmatched CREDIT evidence
  const { data: unmatchedEvidence } = await supabaseAdmin
    .from("payment_evidence")
    .select("*")
    .eq("direction", "CREDIT")
    .eq("reconciliation_state", "unmatched")
    .eq("auth_status", "authenticated");

  if (!unmatchedEvidence || unmatchedEvidence.length === 0 || !isAutoConfirmPaymentEnabled()) {
    return { evidenceRecorded, evidenceReverified, ordersMatched, ambiguousCredits, errors };
  }

  const systemAdminId = await resolveSystemSuperAdminId();
  if (!systemAdminId) {
    errors.push("No super_admin profile available for atomic settlement attribution");
    return { evidenceRecorded, evidenceReverified, ordersMatched, ambiguousCredits, errors };
  }

  const [{ data: pendingRequests }, { data: pendingMaintenance }] = await Promise.all([
    supabaseAdmin
      .from("engagement_payment_requests")
      .select("id, total_payable_paise, status, payment_attempts(id, utr, status)")
      .in("status", ["ready_to_pay", "payment_reported", "under_review"]),
    supabaseAdmin
      .from("maintenance_orders")
      .select("id, order_ref, plan_id, total_amount_paise, declared_utr, status")
      .in("status", ["pending_payment", "verification_pending"]),
  ]);

  for (const evidence of unmatchedEvidence) {
    try {
      const evUtr = String(evidence.utr || "").trim().toLowerCase();
      const evPaise = Number(evidence.amount_paise);

      // 1. Check Maintenance Orders (order_ref memo OR exact declared_utr + exact amount_paise)
      const maintMatch = (pendingMaintenance ?? []).find((mo) => {
        if (Number(mo.total_amount_paise) !== evPaise) return false;
        const utrHit = mo.declared_utr && String(mo.declared_utr).trim().toLowerCase() === evUtr;
        const memoHit =
          mo.order_ref &&
          String(evidence.transaction_info_raw || "").toUpperCase().includes(String(mo.order_ref).toUpperCase());
        return Boolean(utrHit || memoHit);
      });

      if (maintMatch) {
        await verifyMaintenanceOrderAndActivate({
          orderId: maintMatch.id,
          adminUserId: systemAdminId,
          bankReconciliationRef: evidence.utr,
          creditedPaise: evPaise,
          notes: "24/7 iCloud IMAP + Axis Bank DKIM auto-verification",
        });

        await supabaseAdmin
          .from("payment_attributions")
          .upsert(
            {
              target_type: "maintenance_order",
              target_id: maintMatch.id,
              evidence_id: evidence.id,
              attribution_method: maintMatch.declared_utr ? "utr_exact_match" : "bank_order_reference",
              verification_source: "cryptographically_authenticated_axis_alert",
              policy_version: "lit-axis-attribution-v1",
              supporting_evidence: { message_id: evidence.message_id, utr: evidence.utr },
              eligible_for_settlement: true,
            },
            { onConflict: "target_type,target_id" }
          );

        await supabaseAdmin
          .from("payment_evidence")
          .update({ reconciliation_state: "matched", matched_target_type: "maintenance_order", matched_target_id: maintMatch.id })
          .eq("id", evidence.id);

        maintMatch.status = "verified";
        ordersMatched++;
        continue;
      }

      // 2. Check Dedicated Engagement Payment Requests (exact declared UTR + exact paise)
      let matchedReq: (typeof pendingRequests extends Array<infer T> | null ? T : never) | null = null;
      let matchedAttemptId: string | null = null;
      for (const req of pendingRequests ?? []) {
        if (req.status === "approved" || Number(req.total_payable_paise) !== evPaise) continue;
        const attempts = Array.isArray(req.payment_attempts) ? req.payment_attempts : [];
        const hit = attempts.find((a: { id: string; utr?: string }) => a.utr && a.utr.trim().toLowerCase() === evUtr);
        if (hit) {
          matchedReq = req;
          matchedAttemptId = hit.id;
          break;
        }
      }

      if (matchedReq && matchedAttemptId) {
        const res = await settlePaymentRequestFromEvidence({
          paymentRequestId: matchedReq.id,
          paymentAttemptId: matchedAttemptId,
          utr: evidence.utr,
          verifiedAmountPaise: evPaise,
          adminUserId: systemAdminId,
        });

        if (res.ok) {
          await supabaseAdmin
            .from("payment_attributions")
            .upsert(
              {
                target_type: "payment_request",
                target_id: matchedReq.id,
                evidence_id: evidence.id,
                attribution_method: "utr_exact_match",
                verification_source: "cryptographically_authenticated_axis_alert",
                policy_version: "lit-axis-attribution-v1",
                supporting_evidence: { message_id: evidence.message_id, utr: evidence.utr, attempt_id: matchedAttemptId },
                eligible_for_settlement: true,
              },
              { onConflict: "target_type,target_id" }
            );

          await supabaseAdmin
            .from("payment_evidence")
            .update({ reconciliation_state: "matched", matched_target_type: "payment_request", matched_target_id: matchedReq.id })
            .eq("id", evidence.id);

          matchedReq.status = "approved";
          ordersMatched++;
        } else if (res.error) {
          errors.push(`Settlement failed for request ${matchedReq.id}: ${res.error}`);
        }
      }
    } catch (matchErr) {
      errors.push(matchErr instanceof Error ? matchErr.message : String(matchErr));
    }
  }

  return { evidenceRecorded, evidenceReverified, ordersMatched, ambiguousCredits, errors };
}

export async function reconcilePayments(): Promise<ReconciliationSummary> {
  const leaseHolder = `lit-worker-${randomUUID().slice(0, 8)}`;

  const { data: leaseAcquired, error: leaseError } = await supabaseAdmin.rpc(
    "lit_acquire_payment_worker_lease",
    { p_lease_holder: leaseHolder, p_duration_seconds: 60 }
  );

  if (leaseError || !leaseAcquired) {
    return {
      ok: false,
      leaseAcquired: false,
      messagesFetched: 0,
      evidenceRecorded: 0,
      evidenceReverified: 0,
      ordersMatched: 0,
      ambiguousCredits: 0,
      errors: [leaseError ? leaseError.message : "Worker lease currently held by another execution."],
    };
  }

  let messagesFetched = 0;
  let evidenceRecorded = 0;
  let evidenceReverified = 0;
  let ordersMatched = 0;
  let ambiguousCredits = 0;
  const errors: string[] = [];
  let highestUid: number | null = null;
  let uidValidity: number | null = null;
  let mailboxName = "INBOX";

  try {
    const { data: workerState } = await supabaseAdmin
      .from("payment_worker_state")
      .select("last_uid,uid_validity,mailbox_name")
      .eq("id", "primary")
      .maybeSingle();

    const lastUid = Number(workerState?.last_uid ?? 0);
    const expectedUidValidity = Number(workerState?.uid_validity ?? 0);

    const fetchResult = await fetchRecentBankAlerts({ lastUid, expectedUidValidity, limit: 25 });
    messagesFetched = fetchResult.messages.length;
    highestUid = fetchResult.highestUid;
    uidValidity = fetchResult.uidValidity;
    mailboxName = fetchResult.mailboxName;

    const batchResult = await processReconciliationBatch(fetchResult.messages);
    evidenceRecorded = batchResult.evidenceRecorded;
    evidenceReverified = batchResult.evidenceReverified;
    ordersMatched = batchResult.ordersMatched;
    ambiguousCredits = batchResult.ambiguousCredits;
    errors.push(...batchResult.errors);
  } catch (err) {
    errors.push(err instanceof Error ? err.message : String(err));
  } finally {
    await supabaseAdmin.rpc("lit_release_payment_worker_lease", {
      p_lease_holder: leaseHolder,
      p_status: errors.length > 0 ? "error" : "success",
      p_message_count: messagesFetched,
      p_matched_count: ordersMatched,
      p_last_uid: errors.length === 0 ? highestUid : null,
      p_error: errors.length > 0 ? errors.join("; ").slice(0, 500) : null,
      p_uid_validity: uidValidity,
      p_mailbox_name: mailboxName,
    });
  }

  return {
    ok: errors.length === 0,
    leaseAcquired: true,
    messagesFetched,
    evidenceRecorded,
    evidenceReverified,
    ordersMatched,
    ambiguousCredits,
    errors,
  };
}
