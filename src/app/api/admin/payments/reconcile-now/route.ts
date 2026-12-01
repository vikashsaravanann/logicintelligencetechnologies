import { requireAdminApi } from "@/lib/auth/require-admin";
import { reconcilePayments } from "@/lib/payments/reconciler";

export async function POST(req: Request) {
  const adminCheck = await requireAdminApi(req);
  if (!adminCheck.ok) {
    return Response.json({ error: adminCheck.message }, { status: adminCheck.status });
  }

  try {
    const summary = await reconcilePayments();
    return Response.json(summary, {
      status: summary.ok ? 200 : 207,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return Response.json(
      { ok: false, error: error instanceof Error ? error.message : "Reconciliation run failed" },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}
