"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireStaffPortal } from "@/lib/auth/staff-portal";
import { TASK_STATES, type TaskState } from "@/lib/staff/work-status";
import { supabaseAdmin } from "@/lib/supabase/admin";

const Input = z.object({ id: z.string().uuid(), state: z.enum(Object.keys(TASK_STATES) as [TaskState, ...TaskState[]]) });

/** Changes the state of one of the person's own tasks. */
export async function setTaskState(raw: z.input<typeof Input>): Promise<{ ok: true } | { ok: false; error: string }> {
  const ctx = await requireStaffPortal("/staff/tasks");
  const parsed = Input.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "This task cannot be changed." };
  const { data, error } = await supabaseAdmin
    .from("staff_tasks")
    .update({ state: parsed.data.state, updated_at: new Date().toISOString() })
    .eq("id", parsed.data.id)
    .eq("workspace_id", ctx.workspaceId)
    .select("id");
  if (error || !data?.length) return { ok: false, error: "The task could not be saved. Please try again." };
  for (const path of ["/staff/tasks", "/staff/dashboard"]) revalidatePath(path);
  return { ok: true };
}
