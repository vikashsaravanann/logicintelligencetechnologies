"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy, Pencil } from "lucide-react";

/**
 * The user's own message, like Claude's: Copy and Edit appear on hover
 * (desktop) or after a long press / tap (phones and tablets). Editing sends
 * the changed message and replaces everything after it.
 */
export function UserMessage({ content, canEdit, onEdit }: { content: string; canEdit: boolean; onEdit: (text: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(content);
  const [showActions, setShowActions] = useState(false);
  const [copied, setCopied] = useState(false);
  const press = useRef<ReturnType<typeof setTimeout> | null>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!editing || !box.current) return;
    const el = box.current;
    el.focus();
    el.setSelectionRange(el.value.length, el.value.length);
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 320)}px`;
  }, [editing, text]);

  // Long press on touch screens opens the actions.
  const startPress = () => {
    press.current = setTimeout(() => setShowActions(true), 420);
  };
  const endPress = () => {
    if (press.current) clearTimeout(press.current);
  };

  const copy = () => {
    void navigator.clipboard.writeText(content).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    });
  };

  if (editing) {
    return (
      <div className="flex justify-end">
        <div className="w-full max-w-[85%] rounded-[20px] border border-[var(--lit-blue,#1565C0)]/40 bg-white p-2 shadow-sm">
          <textarea
            ref={box}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") setEditing(false);
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing && text.trim()) {
                e.preventDefault();
                setEditing(false);
                onEdit(text.trim());
              }
            }}
            aria-label="Edit your message"
            className="lit-composer-input block max-h-80 w-full resize-none bg-transparent px-2 py-1.5 leading-relaxed text-[var(--lit-ink)] outline-none"
          />
          <div className="flex justify-end gap-2 px-1 pb-1">
            <button type="button" onClick={() => { setText(content); setEditing(false); }} className="rounded-lg border border-[var(--lit-border-light)] px-3 py-1.5 text-[13px] font-semibold text-[var(--lit-navy)] hover:bg-[var(--lit-cloud)]">
              Cancel
            </button>
            <button
              type="button"
              disabled={!text.trim() || text.trim() === content.trim()}
              onClick={() => { setEditing(false); onEdit(text.trim()); }}
              className="rounded-lg bg-[var(--lit-btn-solid-bg,#0B2545)] px-3 py-1.5 text-[13px] font-semibold text-[var(--lit-btn-solid-fg,#FFFFFF)] disabled:opacity-40"
            >
              Send
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="group flex flex-col items-end" onMouseLeave={() => setShowActions(false)}>
      <div
        onTouchStart={startPress}
        onTouchEnd={endPress}
        onTouchMove={endPress}
        onContextMenu={(e) => {
          if (window.matchMedia("(hover: none)").matches) {
            e.preventDefault();
            setShowActions(true);
          }
        }}
        className="max-w-[85%] select-text whitespace-pre-wrap break-words rounded-[20px] rounded-br-md bg-[var(--lit-cloud,#EEF3F8)] px-4 py-2.5 leading-relaxed text-[var(--lit-ink)] [-webkit-touch-callout:none]"
      >
        {content}
      </div>
      <div className={`mt-1 flex items-center gap-0.5 text-[var(--lit-text-muted)] transition-opacity ${showActions ? "opacity-100" : "opacity-0 group-hover:opacity-100 focus-within:opacity-100"}`}>
        <button type="button" onClick={copy} aria-label={copied ? "Copied" : "Copy message"} title={copied ? "Copied" : "Copy"} className="grid h-8 w-8 place-items-center rounded-lg hover:bg-[var(--lit-cloud)] hover:text-[var(--lit-navy)]">
          {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        </button>
        {canEdit ? (
          <button type="button" onClick={() => { setText(content); setEditing(true); setShowActions(false); }} aria-label="Edit message" title="Edit" className="grid h-8 w-8 place-items-center rounded-lg hover:bg-[var(--lit-cloud)] hover:text-[var(--lit-navy)]">
            <Pencil className="h-4 w-4" />
          </button>
        ) : null}
      </div>
    </div>
  );
}
