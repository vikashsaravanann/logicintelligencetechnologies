"use client";

import { useState, type FormEvent } from "react";
import { Check, Pencil } from "lucide-react";

import { cn } from "@/features/groundline/lib/utils";
import type { AnalysisField } from "@/features/groundline/types/analysis";

export function ExtractedFieldCard({
  field,
  onConfirm,
  onEdit,
}: {
  field: AnalysisField;
  onConfirm: (id: string) => void;
  onEdit: (id: string, value: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(field.value ?? "");

  const confidenceLabel =
    field.confidence == null
      ? "Not evaluated"
      : `${Math.round(field.confidence * 100)}% · model-reported`;

  return (
    <div
      className={cn(
        "surface flex flex-col gap-1.5 rounded-2xl p-4",
        field.userConfirmed && "ring-1 ring-gl-success/40",
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-gl-muted">
          {field.label}
        </span>
        <span className="shrink-0 text-[11px] text-gl-muted">{confidenceLabel}</span>
      </div>

      {editing ? (
        <form
          className="flex flex-col gap-2"
          onSubmit={(event: FormEvent<HTMLFormElement>) => {
            event.preventDefault();
            onEdit(field.id, draft.trim());
            setEditing(false);
          }}
        >
          <p className="text-xs text-gl-muted">
            Model value: <span className="font-medium text-gl-ink-soft">{field.modelValue ?? "Not readable"}</span>
          </p>
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label={`Edit ${field.label}`}
            className="w-full rounded-lg border border-gl-line bg-white px-3 py-2 text-sm text-gl-ink focus-visible:border-gl-blue-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gl-blue-accent/30"
          />
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="rounded-lg bg-gl-navy px-3 py-2 text-xs font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gl-blue-accent focus-visible:ring-offset-2"
            >
              Save correction
            </button>
            <button
              type="button"
              onClick={() => { setDraft(field.value ?? ""); setEditing(false); }}
              className="rounded-lg border border-gl-line bg-white px-3 py-2 text-xs font-semibold text-gl-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gl-blue-accent focus-visible:ring-offset-2"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-medium text-gl-ink">
            {field.value ?? <span className="italic text-gl-muted">Not readable</span>}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label={`Edit ${field.label}`}
              onClick={() => {
                setDraft(field.value ?? "");
                setEditing(true);
              }}
              className="rounded-lg p-1.5 text-gl-muted hover:bg-gl-cloud hover:text-gl-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gl-blue-accent"
            >
              <Pencil className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-pressed={field.userConfirmed}
              aria-label={field.userConfirmed ? `Unconfirm ${field.label}` : `Confirm ${field.label}`}
              onClick={() => onConfirm(field.id)}
              className={cn(
                "rounded-lg p-1.5 transition",
                field.userConfirmed
                  ? "bg-gl-success text-white"
                  : "text-gl-muted hover:bg-gl-cloud hover:text-gl-ink",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-gl-blue-accent",
              )}
            >
              <Check className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {field.evidence && <p className="text-xs text-gl-muted">{field.evidence}</p>}
    </div>
  );
}
