"use client";

import { Bold, Heading, Italic, Link2, List, ListOrdered, Redo2, Underline, Undo2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { adminButton } from "@/app/admin/components/ui";
import { safeLink, sanitizeComposeHtml } from "@/lib/email/compose-html";

const TOOLS = [
  { command: "bold", label: "Bold", Icon: Bold },
  { command: "italic", label: "Italic", Icon: Italic },
  { command: "underline", label: "Underline", Icon: Underline },
  { command: "insertUnorderedList", label: "Bullet list", Icon: List },
  { command: "insertOrderedList", label: "Numbered list", Icon: ListOrdered },
  { command: "heading", label: "Heading", Icon: Heading },
  { command: "link", label: "Link", Icon: Link2 },
  { command: "undo", label: "Undo", Icon: Undo2 },
  { command: "redo", label: "Redo", Icon: Redo2 },
] as const;

const tool = "grid h-9 w-8 place-items-center sm:w-9 rounded-lg text-[var(--lit-navy,#0B2545)] hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1565C0]/50 aria-pressed:bg-slate-200";

/**
 * The writing area. It uses the editing that every browser has (contentEditable),
 * so no editor library is needed. `initial` is read once: change `key` to start again.
 */
export function RichEditor({ initial, onChange }: { initial: string; onChange: (html: string) => void }) {
  const area = useRef<HTMLDivElement>(null);
  const range = useRef<Range | null>(null);
  const start = useRef(initial);
  const [active, setActive] = useState<string[]>([]);
  const [link, setLink] = useState<string | null>(null);

  useEffect(() => {
    if (area.current) area.current.innerHTML = sanitizeComposeHtml(start.current);
    document.execCommand("defaultParagraphSeparator", false, "div");
  }, []);

  useEffect(() => {
    const read = () => {
      const selection = document.getSelection();
      if (!selection?.rangeCount || !area.current?.contains(selection.anchorNode)) return;
      range.current = selection.getRangeAt(0).cloneRange();
      const on: string[] = TOOLS.slice(0, 5).map((t) => t.command).filter((c) => document.queryCommandState(c));
      if (document.queryCommandValue("formatBlock").toLowerCase() === "h2") on.push("heading");
      setActive(on);
    };
    document.addEventListener("selectionchange", read);
    return () => document.removeEventListener("selectionchange", read);
  }, []);

  const changed = () => onChange(area.current?.innerHTML ?? "");

  const run = (command: string, value?: string) => {
    area.current?.focus();
    document.execCommand(command, false, value);
    changed();
  };

  const press = (command: (typeof TOOLS)[number]["command"]) => {
    if (command === "link") return setLink("https://");
    if (command === "heading") return run("formatBlock", active.includes("heading") ? "<div>" : "<h2>");
    run(command);
  };

  const addLink = () => {
    const value = (link ?? "").trim();
    const href = safeLink(/^[^\s:/]+@[^\s/]+$/.test(value) ? `mailto:${value}` : /^[a-z]+:/i.test(value) ? value : `https://${value}`);
    if (!href) return;
    area.current?.focus();
    const selection = document.getSelection();
    if (range.current) {
      selection?.removeAllRanges();
      selection?.addRange(range.current);
    }
    // Without selected words the address itself becomes the link.
    if (selection?.isCollapsed) {
      const a = document.createElement("a");
      a.href = href;
      a.textContent = value.replace(/^mailto:/, "");
      run("insertHTML", a.outerHTML);
    } else run("createLink", href);
    setLink(null);
  };

  return (
    <div>
      <div role="toolbar" aria-label="Text format" className="flex flex-wrap items-center gap-0.5 border-b border-[var(--lit-border-light,#DFE7EF)] px-2 py-1.5 sm:gap-1 sm:px-3">
        {TOOLS.map(({ command, label, Icon }) => (
          <button key={command} type="button" title={label} aria-label={label} aria-pressed={command === "undo" || command === "redo" || command === "link" ? undefined : active.includes(command)} className={tool} onMouseDown={(e) => e.preventDefault()} onClick={() => press(command)}>
            <Icon aria-hidden className="h-4 w-4" />
          </button>
        ))}
      </div>
      {link !== null ? (
        <div className="flex flex-wrap items-center gap-2 border-b border-[var(--lit-border-light,#DFE7EF)] bg-slate-50 px-4 py-2">
          <input
            autoFocus
            aria-label="Link address"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") { e.preventDefault(); addLink(); }
              if (e.key === "Escape") setLink(null);
            }}
            className="h-8 min-w-0 flex-1 rounded-lg border border-[var(--lit-border-light,#DFE7EF)] bg-white px-2 text-sm"
          />
          <button type="button" className={adminButton("primary", "sm")} onClick={addLink}>Add link</button>
          <button type="button" className={adminButton("secondary", "sm")} onClick={() => setLink(null)}>Close</button>
        </div>
      ) : null}
      <div
        ref={area}
        role="textbox"
        aria-multiline="true"
        aria-label="Message"
        contentEditable
        suppressContentEditableWarning
        onInput={changed}
        onPaste={(e) => {
          e.preventDefault();
          const html = e.clipboardData.getData("text/html");
          if (html) run("insertHTML", sanitizeComposeHtml(html));
          else run("insertText", e.clipboardData.getData("text/plain"));
        }}
        onDrop={(e) => e.preventDefault()}
        className="min-h-[260px] break-words px-4 py-3 text-[15px] leading-6 text-[var(--lit-navy,#0B2545)] focus:outline-none [&_a]:text-[#1565C0] [&_a]:underline [&_h2]:my-2 [&_h2]:text-lg [&_h2]:font-bold [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-6 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-6"
      />
    </div>
  );
}
