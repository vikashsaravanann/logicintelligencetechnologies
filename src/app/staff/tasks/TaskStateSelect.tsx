"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { TASK_STATES, type TaskState } from "@/lib/staff/work-status";
import { setTaskState } from "./actions";

export function TaskStateSelect({ id, title, state }: { id: string; title: string; state: string }) {
  const [value, setValue] = useState(state);
  const [pending, start] = useTransition();
  const change = (next: TaskState) => {
    const before = value;
    setValue(next);
    start(async () => {
      const result = await setTaskState({ id, state: next }).catch(() => ({ ok: false as const, error: "The task could not be saved. Please try again." }));
      if (result.ok) return void toast.success("Task saved.");
      setValue(before);
      toast.error(result.error);
    });
  };
  return (
    <select aria-label={`State of ${title}`} value={value} disabled={pending} onChange={(event) => change(event.target.value as TaskState)} className="h-10 shrink-0 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-800 disabled:opacity-60">
      {value in TASK_STATES ? null : <option value={value}>{value}</option>}
      {Object.entries(TASK_STATES).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  );
}
