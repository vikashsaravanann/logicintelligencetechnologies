import { timingSafeEqual } from "node:crypto";
import { checkImapConnection } from "@/lib/payments/imap-client";
import { requireAdminApi } from "@/lib/auth/require-admin";
import { supabaseAdmin } from "@/lib/supabase/admin";

function verifySecret(request: Request): boolean {
  const secret =
    process.env.LIT_PAYMENT_RECONCILE_SECRET ||
    process.env.CSC_PAYMENT_RECONCILE_SECRET ||
    process.env.RECONCILIATION_CRON_SECRET;
  if (!secret || secret.length < 32) return false;
  const authHeader = request.headers.get("authorization") ?? "";
  const expected = Buffer.from(`Bearer ${secret}`);
  const supplied = Buffer.from(authHeader);
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

export async function GET(request: Request) {
  let authorized = verifySecret(request);
  if (!authorized) {
    const adminCheck = await requireAdminApi(request);
    if (adminCheck.ok) authorized = true;
  }

  if (!authorized) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  let workerState = {
    last_uid: 0,
    uid_validity: 0,
    last_sync_status: "idle",
    last_sync_started_at: null as string | null,
    last_sync_completed_at: null as string | null,
    last_sync_message_count: 0,
    last_sync_matched_count: 0,
    last_error: null as string | null,
    mailbox_name: "INBOX",
  };

  try {
    const { data } = await supabaseAdmin
      .from("payment_worker_state")
      .select("last_uid, uid_validity, last_sync_status, last_sync_started_at, last_sync_completed_at, last_sync_message_count, last_sync_matched_count, last_error, mailbox_name")
      .eq("id", "primary")
      .maybeSingle();

    if (data) {
      workerState = {
        last_uid: Number(data.last_uid ?? 0),
        uid_validity: Number(data.uid_validity ?? 0),
        last_sync_status: data.last_sync_status,
        last_sync_started_at: data.last_sync_started_at,
        last_sync_completed_at: data.last_sync_completed_at,
        last_sync_message_count: data.last_sync_message_count,
        last_sync_matched_count: data.last_sync_matched_count,
        last_error: data.last_error,
        mailbox_name: data.mailbox_name,
      };
    }
  } catch {
    // Graceful degradation if worker state table has not yet migrated
  }

  const imapResult = await checkImapConnection({
    lastUid: workerState.last_uid,
    uidValidity: workerState.uid_validity,
  });

  const uidValidityAligned =
    !imapResult.ok ||
    workerState.uid_validity === 0 ||
    imapResult.uidValidity === workerState.uid_validity;

  return Response.json(
    {
      ok: imapResult.ok,
      message: imapResult.message,
      error: imapResult.error,
      mailbox: imapResult.ok
        ? { name: imapResult.mailboxSelected || workerState.mailbox_name, total_messages: imapResult.totalMessages ?? 0 }
        : undefined,
      worker: {
        last_uid: workerState.last_uid,
        uid_validity: workerState.uid_validity,
        live_uid_validity: imapResult.uidValidity ?? 0,
        uid_validity_aligned: uidValidityAligned,
        backlog_estimate: imapResult.backlogEstimate ?? 0,
        last_sync_status: workerState.last_sync_status,
        last_sync_completed_at: workerState.last_sync_completed_at,
        last_error: workerState.last_error,
      },
    },
    { status: imapResult.ok ? 200 : 503, headers: { "Cache-Control": "no-store" } }
  );
}
