import crypto from 'crypto';
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { requireAdminApi } from '@/lib/auth/require-admin';

export const dynamic = 'force-dynamic';

function isValidCronAuth(authHeader: string | null): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || !authHeader) return false;
  const expected = `Bearer ${secret}`;
  if (authHeader.length !== expected.length) return false;
  return crypto.timingSafeEqual(Buffer.from(authHeader), Buffer.from(expected));
}

function getServiceClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function runInvoiceReminders() {
  const supabase = getServiceClient();
  if (!supabase) {
    return {
      ok: true,
      processed: 0,
      message: 'Service role client unavailable; skipped reminder sweep.',
    };
  }

  const nowIso = new Date().toISOString();
  const { data: dueInvoices, error } = await supabase
    .from('invoices')
    .select('id, invoice_number, status, due_date')
    .in('status', ['issued', 'pending', 'overdue'])
    .lt('due_date', nowIso)
    .limit(50);

  if (error) {
    return {
      ok: false,
      processed: 0,
      error: error.message,
    };
  }

  return {
    ok: true,
    processed: dueInvoices?.length ?? 0,
    checkedAt: nowIso,
  };
}

export async function GET(req: NextRequest) {
  const cronOk = isValidCronAuth(req.headers.get('authorization'));
  if (!cronOk) {
    const admin = await requireAdminApi(req);
    if (!admin.ok) {
      return NextResponse.json({ error: admin.message }, { status: admin.status });
    }
  }

  const result = await runInvoiceReminders();
  return NextResponse.json(result, { status: result.ok ? 200 : 500 });
}

export async function POST(req: NextRequest) {
  return GET(req);
}
