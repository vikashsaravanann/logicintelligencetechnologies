import { NextRequest, NextResponse } from 'next/server';
import { submitMaintenanceUtr } from '@/lib/subscriptions/service';
import { reconcilePayments } from '@/lib/payments/reconciler';
import { clientIp, rateLimit } from '@/lib/ai/rate-limit';

export async function POST(req: NextRequest) {
  try {
    if (!(await rateLimit(`sub-utr:${clientIp(req)}`, 15, 60_000))) {
      return NextResponse.json({ error: 'Too many UTR submission attempts. Please wait a minute and try again.' }, { status: 429 });
    }
    const body = await req.json();
    const { orderRef, secureToken, declaredUtr, declaredPayeeName, paymentProofUrl } = body;

    if (!orderRef || !secureToken || !declaredUtr || !declaredPayeeName) {
      return NextResponse.json(
        { error: 'Missing required parameters: orderRef, secureToken, declaredUtr, declaredPayeeName are mandatory.' },
        { status: 400 }
      );
    }

    const updatedOrder = await submitMaintenanceUtr({
      orderRef,
      secureToken,
      declaredUtr,
      declaredPayeeName,
      paymentProofUrl,
    });

    if (process.env.NODE_ENV !== 'test') {
      try {
        await reconcilePayments();
      } catch (reconcileErr) {
        console.warn('[subscriptions/submit-utr] non-blocking reconcile error:', reconcileErr);
      }
    }

    const safeOrder = updatedOrder ? {
      id: updatedOrder.id,
      orderRef: updatedOrder.order_ref,
      planId: updatedOrder.plan_id,
      status: updatedOrder.status,
      declaredUtr: updatedOrder.declared_utr,
      declaredPayeeName: updatedOrder.declared_payee_name,
      declaredPaymentTime: updatedOrder.declared_payment_time,
      updatedAt: updatedOrder.updated_at,
    } : null;

    return NextResponse.json({
      success: true,
      message: 'Payment report recorded. Your transaction is now pending Super Admin bank reconciliation.',
      order: safeOrder,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Internal Server Error';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
