"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireCapabilityAction } from "@/lib/auth/session";
import { recordAdminAction } from "@/lib/admin/audit";
import { getQuotationById, getQuotationLineItems, saveQuotationLineItems } from "@/lib/quotations/db";

const Input = z.object({
  quotationId: z.string().uuid(),
  lines: z
    .array(
      z.object({
        service_code: z.string().min(2).max(20),
        quantity: z.number().int().min(1).max(10_000),
        unitRupees: z.number().min(0).max(10_000_000).nullable(),
        noCharge: z.boolean(),
      })
    )
    .min(1)
    .max(200),
});

const EDITABLE = new Set(["draft", "changes_requested"]);

/**
 * Change the quantity and unit price of lines on a draft quotation.
 * Totals and the two 50% milestones are recalculated on the server, so the
 * PDF and the Cashfree payment amounts always follow the saved prices.
 */
export async function updateQuotationLinePrices(input: z.infer<typeof Input>): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await requireCapabilityAction("proposals.write", "quotation.line_prices");
  const parsed = Input.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Check the quantities and prices, then try again." };
  const { quotationId, lines } = parsed.data;

  const quotation = await getQuotationById(quotationId);
  if (!quotation) return { ok: false, error: "Quotation not found." };
  if (!EDITABLE.has(quotation.status)) return { ok: false, error: "Only draft quotations, or ones the client asked to change, can be edited. Duplicate it to change prices." };

  const current = await getQuotationLineItems(quotationId);
  const byCode = new Map(lines.map((l) => [l.service_code, l]));
  const next = current.map((line, idx) => {
    const edit = byCode.get(line.service_code);
    const noCharge = edit ? edit.noCharge : line.included_at_no_additional_charge;
    const unitPaise = edit ? (noCharge ? 0 : edit.unitRupees === null ? null : Math.round(edit.unitRupees * 100)) : line.quoted_unit_price_paise;
    return {
      service_code: line.service_code,
      category_code: line.category_code,
      category_name: line.category_name,
      title: line.title,
      scope_summary: line.scope_summary,
      deliverables: line.deliverables,
      unit: line.unit,
      quantity: edit ? edit.quantity : line.quantity,
      quoted_unit_price_paise: unitPaise,
      included_at_no_additional_charge: noCharge,
      inclusion_rationale: line.inclusion_rationale,
      is_selected: line.is_selected,
      sort_order: line.sort_order ?? (idx + 1) * 10,
    };
  });

  try {
    await saveQuotationLineItems(quotationId, next);
  } catch {
    return { ok: false, error: "Could not save the prices. Please try again." };
  }

  await recordAdminAction({
    actor: { userId: session.userId, email: session.email, role: session.role },
    action: "quotation.line_prices",
    capability: "proposals.write",
    target: { type: "quotation", id: quotationId },
    outcome: "succeeded",
    metadata: { lines: lines.length },
  });
  revalidatePath(`/admin/quotations/${quotationId}`);
  revalidatePath("/admin/quotations");
  return { ok: true };
}
