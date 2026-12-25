"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { MessageSquareText, Send, XCircle } from "lucide-react";
import { toast } from "sonner";
import { adminButton } from "@/components/portal/ui";
import { errorText } from "@/lib/ui/error-text";
import { answerApplication } from "./answer-actions";
import { APPLICATION_ANSWERS, type ApplicationAnswer } from "./answers";

/** "Send Information" and "Decline". The email is shown before it is sent. */
export function AnswerApplication({ id, name, role }: { id: string; name: string; role: string }) {
  const router = useRouter();
  const [open, setOpen] = useState<ApplicationAnswer | null>(null);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();

  const send = () => {
    if (!open) return;
    start(async () => {
      try {
        const result = await answerApplication({ id, answer: open, message });
        if (!result.ok) return void toast.error(result.error);
        toast.success(`Your answer was sent to ${name}. The form is open for this person again.`);
        setOpen(null);
        setMessage("");
        router.refresh();
      } catch (error) {
        toast.error(errorText(error, "The answer could not be sent. Please try again."));
      }
    });
  };

  return (
    <div className={open ? "w-full" : "contents"}>
      <div className="flex flex-wrap items-center gap-2.5">
        {(Object.keys(APPLICATION_ANSWERS) as ApplicationAnswer[]).reverse().map((kind) => {
          const Icon = kind === "declined" ? XCircle : MessageSquareText;
          return (
            <button key={kind} type="button" aria-expanded={open === kind} onClick={() => setOpen(open === kind ? null : kind)} className={adminButton("secondary", "md")}>
              <Icon aria-hidden className="h-3.5 w-3.5" />
              <span>{APPLICATION_ANSWERS[kind].button}</span>
            </button>
          );
        })}
      </div>
      {open ? (
        <div className="mt-4 w-full space-y-3 rounded-2xl border border-[#DFE7EF] bg-[#F8FAFC] p-4 text-left">
          <p className="text-xs font-semibold text-[#0B2545]">Email to {name}</p>
          <p className="text-sm leading-relaxed text-[#334155]">{APPLICATION_ANSWERS[open].text(role)}</p>
          <label className="block text-xs font-semibold text-[#0B2545]">
            {APPLICATION_ANSWERS[open].hint}
            <textarea value={message} onChange={(event) => setMessage(event.target.value)} rows={4} maxLength={4000} className="mt-1.5 block w-full rounded-xl border border-[#DFE7EF] bg-white p-3 text-sm font-normal text-[#121826]" />
          </label>
          <div className="flex flex-wrap justify-end gap-2.5">
            <button type="button" onClick={() => setOpen(null)} disabled={pending} className={adminButton("secondary", "md")}>Cancel</button>
            <button type="button" onClick={send} disabled={pending || (open === "information" && message.trim().length < 5)} className={adminButton("primary", "md")}>
              <Send aria-hidden className="h-3.5 w-3.5" />
              <span>{pending ? "Sending…" : open === "declined" ? "Decline and Send" : "Send"}</span>
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
