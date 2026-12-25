import { requireStaffPortal } from "@/lib/auth/staff-portal";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import { formatIST } from "@/lib/format/datetime";
import { TaskStateSelect } from "./TaskStateSelect";

export const dynamic = "force-dynamic";

export default async function StaffTasksPage() {
  const ctx = await requireStaffPortal("/staff/tasks");

  const tasks = await must(supabaseAdmin
    .from("staff_tasks")
    .select("id, title, description_safe, priority, state, due_at")
    .eq("workspace_id", ctx.workspaceId)
    .order("created_at", { ascending: false }));

  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Tasks</h1>
      {tasks && tasks.length > 0 ? (
        <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white">
          {tasks.map((t) => (
            <li key={t.id} className="flex flex-wrap items-start justify-between gap-3 px-4 py-3">
              <div className="min-w-0 flex-1 basis-56">
                <p className="break-words font-medium text-slate-900">{t.title}</p>
                <p className="text-xs text-slate-500">
                  {`Priority: ${t.priority}`}
                  {t.due_at ? ` · Due ${formatIST(t.due_at, "date")}` : ""}
                </p>
                {t.description_safe ? (
                  <p className="mt-1 break-words text-sm text-slate-600">{t.description_safe}</p>
                ) : null}
              </div>
              {t.state === "cancelled" ? <span className="text-sm text-slate-500">Cancelled</span> : <TaskStateSelect id={t.id} title={t.title} state={t.state} />}
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-slate-500">No tasks assigned.</p>
      )}
    </div>
  );
}
