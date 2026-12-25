import "server-only";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { logicPlan, type LogicPlanId } from "@/config/logic-plans";

const db = supabaseAdmin as any;
const PERIOD_MS = 30 * 24 * 3600_000;

export type ActiveLogicPlan = { id: LogicPlanId; name: string; until: string | null };

const FOUNDER_MAX_EMAIL = "createwithvikash@gmail.com";

/** The founder's own account has no plan, session, weekly or per-minute limit. Only a confirmed address counts. */
export function isUnlimitedAccount(user: Readonly<{ email?: string | null; email_confirmed_at?: string | null }>): boolean {
  return Boolean(user.email_confirmed_at) && user.email?.trim().toLowerCase() === FOUNDER_MAX_EMAIL;
}

/** Resolve the authenticated founder entitlement or the plan in its protected subscription row. */
export async function activeLogicPlan(userId: string, email?: string | null): Promise<ActiveLogicPlan> {
  if (email?.trim().toLowerCase() === FOUNDER_MAX_EMAIL) {
    const p = logicPlan("max");
    return { id: p.id, name: p.name, until: null };
  }

  const data = await must(db
    .from("logic_plan_subscriptions")
    .select("plan_id, current_period_end")
    .eq("user_id", userId)
    .maybeSingle());
  if (data && new Date(data.current_period_end).getTime() > Date.now()) {
    const p = logicPlan(data.plan_id);
    return { id: p.id, name: p.name, until: data.current_period_end };
  }
  const p = logicPlan("included");
  return { id: p.id, name: p.name, until: null };
}

/**
 * Called once when a Cashfree payment for a plan is confirmed. Adds 30 days:
 * from today, or from the current end date when the same plan is still active
 * (so renewing early never loses days). Returns the new end date for the email.
 */
export async function activateLogicPlan(order: { id: string; item_slug: string; item_options: Record<string, unknown> | null }): Promise<string | null> {
  const userId = (order.item_options as { userId?: string } | null)?.userId;
  const plan = logicPlan(order.item_slug);
  if (!userId || plan.pricePaise === null) return null;

  const current = await must(db.from("logic_plan_subscriptions").select("plan_id, current_period_end, last_order_id").eq("user_id", userId).maybeSingle());
  if (current?.last_order_id === order.id) return new Date(current.current_period_end).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" });

  const now = Date.now();
  const currentEnd = current ? new Date(current.current_period_end).getTime() : 0;
  const start = current?.plan_id === plan.id && currentEnd > now ? currentEnd : now;
  const end = new Date(start + PERIOD_MS).toISOString();

  const { error } = await db
    .from("logic_plan_subscriptions")
    .upsert({ user_id: userId, plan_id: plan.id, current_period_end: end, last_order_id: order.id, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) {
    console.error("[logic-plan] activation failed", error.message);
    return null;
  }
  return new Date(end).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" });
}
