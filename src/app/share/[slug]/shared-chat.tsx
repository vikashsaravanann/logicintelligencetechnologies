"use client";

import { LogicMarkdown } from "@/features/logic-ai/LogicMarkdown";

export function SharedChat({ messages }: { messages: { role: "user" | "assistant"; content: string; model: string | null }[] }) {
  return (
    <div className="mt-8 flex flex-col gap-8 text-[15.5px]">
      {messages.map((m, i) =>
        m.role === "user" ? (
          <div key={i} className="ml-auto max-w-[85%] whitespace-pre-wrap rounded-[22px] bg-[var(--lit-cloud,#F1F5F9)] px-4 py-3 text-[var(--lit-ink,#0F172A)]">
            {m.content}
          </div>
        ) : (
          <div key={i} className="min-w-0">
            <LogicMarkdown content={m.content} />
            {m.model ? <p className="mt-1 text-[11.5px] text-[var(--lit-text-muted,#52677C)]">{m.model}</p> : null}
          </div>
        ),
      )}
    </div>
  );
}
