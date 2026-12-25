import { NextResponse, type NextRequest } from "next/server";
import { recordAdminAction } from "@/lib/admin/audit";
import { toCsv } from "@/lib/admin/exports/csv";
import { loadReport } from "@/lib/admin/exports/load";
import { exportPdf } from "@/lib/admin/exports/pdf";
import { isExportKind } from "@/lib/admin/exports/types";
import { FOUNDER_ONLY_MESSAGE, isFounderAccount } from "@/lib/auth/founder-account";
import { requireCapabilityApi } from "@/lib/auth/session";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

/** Downloads payments, enquiries or clients as PDF or CSV. Reserved for the founder's own account; every attempt is logged. */
export async function GET(req: NextRequest, ctx: { params: Promise<{ kind: string }> }) {
  const { kind } = await ctx.params;
  const format = req.nextUrl.searchParams.get("format") ?? "pdf";
  if (!isExportKind(kind) || (format !== "pdf" && format !== "csv")) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const auth = await requireCapabilityApi(req, "payment.verify");
  if (!auth.ok) return NextResponse.json({ error: auth.message }, { status: auth.status });
  const log = (outcome: "succeeded" | "failed" | "denied", metadata: Record<string, unknown> = {}) =>
    recordAdminAction({ actor: auth.session, action: "data.export", capability: "payment.verify", target: { type: "export", id: kind }, outcome, metadata: { format, ...metadata }, request: req });

  if (!isFounderAccount(auth.session)) {
    await log("denied");
    return NextResponse.json({ error: FOUNDER_ONLY_MESSAGE, reserved: true }, { status: 403 });
  }
  try {
    const report = await loadReport(kind);
    const body = format === "csv" ? Buffer.from(toCsv(report.csv.headers, report.csv.rows), "utf8") : await exportPdf(report);
    await log("succeeded", { rows: report.csv.rows.length });
    return new NextResponse(new Uint8Array(body), {
      headers: {
        "Content-Type": format === "csv" ? "text/csv; charset=utf-8" : "application/pdf",
        "Content-Disposition": `attachment; filename="${report.filename}.${format}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("[export]", kind, error);
    await log("failed");
    return NextResponse.json({ error: "The report could not be made. Please try again." }, { status: 500 });
  }
}
