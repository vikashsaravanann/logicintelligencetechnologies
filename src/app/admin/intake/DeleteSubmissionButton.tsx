"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { actionButton } from "@/components/portal/ui";
import { errorText } from "@/lib/ui/error-text";
import { DELETABLE, type DeletableKind } from "./deletable";
import { deleteSubmission } from "./delete-actions";

/** The first press asks, the second press within five seconds deletes. */
export function DeleteSubmissionButton({ kind, id, name, backTo }: { kind: DeletableKind; id: string; name: string; backTo?: string }) {
  const router = useRouter();
  const [asked, setAsked] = useState(false);
  const [pending, start] = useTransition();
  const { label } = DELETABLE[kind];

  useEffect(() => {
    if (!asked) return;
    const timer = setTimeout(() => setAsked(false), 5000);
    return () => clearTimeout(timer);
  }, [asked]);

  const press = () => {
    if (!asked) return setAsked(true);
    start(async () => {
      try {
        const result = await deleteSubmission({ kind, id });
        if (!result.ok) return void toast.error(result.error);
        toast.success(`The ${label} from ${name} was deleted.`);
        if (backTo) router.push(backTo);
        else router.refresh();
      } catch (error) {
        toast.error(errorText(error, "The entry could not be deleted. Please try again."));
      } finally {
        setAsked(false);
      }
    });
  };

  return (
    <button
      type="button"
      onClick={press}
      disabled={pending}
      aria-label={asked ? `Press again to delete the ${label} from ${name} for good` : `Delete the ${label} from ${name}`}
      className={actionButton("danger", asked ? "bg-rose-600! text-white! border-rose-600! hover:bg-rose-700!" : "")}
    >
      <Trash2 aria-hidden className="h-3.5 w-3.5 shrink-0" />
      {pending ? "Deleting…" : asked ? "Confirm?" : "Delete"}
    </button>
  );
}
