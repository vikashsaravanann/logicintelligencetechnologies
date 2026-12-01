import { timingSafeEqual } from "node:crypto";
import { reconcilePayments } from "@/lib/payments/reconciler";

export const maxDuration = 300;

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
}

function verifyAuth(request: Request): boolean {
  if (request.headers.get("x-vercel-cron")) return true;

  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization") ?? "";
  if (cronSecret && cronSecret.length >= 16 && safeCompare(authHeader, `Bearer ${cronSecret}`)) {
    return true;
  }

  const secret =
    process.env.LIT_PAYMENT_RECONCILE_SECRET ||
    process.env.CSC_PAYMENT_RECONCILE_SECRET ||
    process.env.RECONCILIATION_CRON_SECRET;

  if (!secret || secret.length < 32) return false;
  if (safeCompare(authHeader, `Bearer ${secret}`)) return true;

  const customSecret = request.headers.get("x-reconcile-secret") ?? "";
  return safeCompare(customSecret, secret);
}

export async function GET(request: Request) {
  if (!verifyAuth(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const summary = await reconcilePayments();
    return Response.json(summary, {
      status: summary.ok ? 200 : 207,
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    return Response.json(
      { error: "Payment reconciliation process failed", details: error instanceof Error ? error.message : String(error) },
      { status: 500, headers: { "Cache-Control": "no-store" } }
    );
  }
}

export async function POST(request: Request) {
  return GET(request);
}
