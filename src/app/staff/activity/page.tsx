import { requireStaffPortal } from "@/lib/auth/staff-portal";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { formatIST } from "@/lib/format/datetime";

export const dynamic = "force-dynamic";

type Entry = { id: string; action: string; target_type: string | null; outcome: string | null; occurred_at: string };

const label = (action: string) =>
  action.replace(/[._]/g, " ").replace(/\s+/g, " ").trim().replace(/^\w/, (c) => c.toUpperCase());

export default async function StaffActivityPage() {
  const ctx = await requireStaffPortal("/staff/activity");
  // Only this person's own actions.
  const { data, error } = await supabaseAdmin
    .from("admin_audit_log")
    .select("id,action,target_type,outcome,occurred_at")
    .eq("actor_user_id", ctx.userId)
    .order("occurred_at", { ascending: false })
    .limit(100);
  if (error) console.error("[staff-activity]", error.message);
  const rows = (data || []) as Entry[];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Activity</h1>
        <p className="mt-1 text-sm text-slate-600">Your last 100 recorded actions in the workspace.</p>
      </div>
      {error ? (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">Activity could not be loaded right now. Please try again shortly.</div>
      ) : rows.length === 0 ? (
        <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">No activity recorded yet.</div>
      ) : (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {rows.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-sm">
              <div className="min-w-0">
                <p className="font-medium text-slate-900">{label(r.action)}</p>
                {r.target_type ? <p className="text-xs text-slate-500">{label(r.target_type)}</p> : null}
              </div>
              <div className="flex items-center gap-3">
                {r.outcome ? (
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${r.outcome === "succeeded" ? "bg-emerald-50 text-emerald-800" : "bg-rose-50 text-rose-800"}`}>
                    {r.outcome === "succeeded" ? "Done" : label(r.outcome)}
                  </span>
                ) : null}
                <span className="whitespace-nowrap text-xs text-slate-500">{formatIST(r.occurred_at)}</span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
