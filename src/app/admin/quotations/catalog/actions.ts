"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { requireCapabilityAction } from "@/lib/auth/session";
import { recordAdminAction } from "@/lib/admin/audit";
import { CANONICAL_SERVICES_CATALOG } from "@/lib/quotations/catalog-seed-data";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const db = supabaseAdmin as any;

const Input = z.object({
  code: z.string().regex(/^[A-Z]{2}-\d{2}$/),
  // Rupees; null clears the starting price. Up to ₹1 crore per unit.
  rupees: z.number().positive().max(10_000_000).multipleOf(0.01).nullable(),
});

/** Set or clear the starting price of one catalog service. Quotations copy it as an editable default. */
export async function saveCatalogPrice(input: { code: string; rupees: number | null }): Promise<{ ok: true; paise: number | null } | { ok: false; error: string }> {
  const session = await requireCapabilityAction("proposals.write", "quotation_catalog.price");
  const parsed = Input.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Enter a price between ₹0.01 and ₹1,00,00,000, or leave it empty." };
  const { code, rupees } = parsed.data;
  const paise = rupees === null ? null : Math.round(rupees * 100);

  const seed = CANONICAL_SERVICES_CATALOG.find((s) => s.service_code === code);
  const { data: row } = await db.from("quotation_services_catalog").select("id").eq("code", code).maybeSingle();
  let error: { message: string } | null = null;
  if (row) {
    ({ error } = await db.from("quotation_services_catalog").update({ default_unit_price_paise: paise }).eq("id", row.id));
  } else if (seed) {
    ({ error } = await db.from("quotation_services_catalog").insert({
      code,
      category_code: seed.category_code,
      category_name: seed.category_name,
      title: seed.title,
      client_scope_summary: seed.scope_description,
      default_deliverables: seed.deliverables,
      unit: seed.unit,
      is_one_time: seed.pricing_type !== "recurring",
      default_unit_price_paise: paise,
      is_active: seed.is_active,
      sort_order: Math.round(seed.sort_order),
    }));
  } else {
    return { ok: false, error: "Unknown service." };
  }
  if (error) return { ok: false, error: "Could not save the price. Please try again." };

  await recordAdminAction({
    actor: { userId: session.userId, email: session.email, role: session.role },
    action: "quotation_catalog.price",
    capability: "proposals.write",
    target: { type: "quotation_service", id: code },
    outcome: "succeeded",
    metadata: { paise },
  });
  revalidatePath("/admin/quotations/catalog");
  revalidatePath("/admin/quotations/new");
  return { ok: true, paise };
}
