"use client";

import { memo } from "react";
import dynamic from "next/dynamic";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";

const CodeBlock = dynamic(() => import("@/components/ai/code-block"), { ssr: false });

const SAFE_IMAGE_SRC =
  /^(?:\/images\/[a-z0-9/._-]+|https:\/\/([a-z0-9-]+\.)*logicintelligencetechnologies\.in\/[^\s"'<>]+|data:image\/(?:png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+)$/i;

const components: Components = {
  pre: ({ children }) => <>{children}</>,
  code({ className, children }) {
    const match = /language-(\w+)/.exec(className ?? "");
    const text = String(children ?? "").replace(/\n$/, "");
    if (match || text.includes("\n")) return <CodeBlock language={match?.[1] ?? "text"} code={text} />;
    return <code className="rounded-md bg-[var(--lit-cloud,#F1F5F9)] px-1.5 py-0.5 font-mono text-[0.88em] text-[var(--lit-navy,#0B2545)]">{children}</code>;
  },
  // Lethal-Trifecta defense: never auto-fetch arbitrary external Markdown images (prevents silent URL data exfiltration).
  img: ({ src, alt }) => {
    const raw = typeof src === "string" ? src.trim() : "";
    if (raw && SAFE_IMAGE_SRC.test(raw)) {
      return (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={raw} alt={alt ?? ""} loading="lazy" className="my-2 max-h-80 rounded-xl border border-black/10 object-contain" />
      );
    }
    let host = "external";
    try {
      if (raw) host = new URL(raw).hostname || host;
    } catch {
      /* keep fallback label */
    }
    return <span className="inline-block rounded-md bg-black/[0.05] px-2 py-0.5 font-mono text-[0.82em] text-[var(--lit-text-muted,#52677C)]">[External image blocked: {host}]</span>;
  },
  a: ({ href, children }) => {
    // Only our own pages are clickable. Outside links (news sites, social media…) show as
    // plain text: a bare URL becomes just the site name.
    const ours = !!href && (/^\/(?!\/)/.test(href) || /^https?:\/\/([a-z0-9-]+\.)*logicintelligencetechnologies\.in(\/|$)/i.test(href) || href.startsWith("mailto:") || href.startsWith("#"));
    if (!ours) {
      const text = typeof children === "string" ? children : Array.isArray(children) && children.length === 1 && typeof children[0] === "string" ? children[0] : null;
      if (text && /^(https?:\/\/|www\.)/i.test(text)) {
        let site = text;
        try {
          site = new URL(text.startsWith("www.") ? `https://${text}` : text).hostname.replace(/^www\./, "");
        } catch {}
        return <span>{site}</span>;
      }
      return <span>{children}</span>;
    }
    return (
      <a href={href} className="font-medium text-[var(--lit-blue,#1565C0)] underline underline-offset-2 hover:no-underline">
        {children}
      </a>
    );
  },
  p: ({ children }) => <p className="my-2.5 leading-[1.7]">{children}</p>,
  h1: ({ children }) => <h3 className="mt-5 mb-2 text-[1.15em] font-bold text-[var(--lit-navy,#0B2545)]">{children}</h3>,
  h2: ({ children }) => <h3 className="mt-5 mb-2 text-[1.1em] font-bold text-[var(--lit-navy,#0B2545)]">{children}</h3>,
  h3: ({ children }) => <h4 className="mt-4 mb-1.5 text-[1.02em] font-bold text-[var(--lit-navy,#0B2545)]">{children}</h4>,
  ul: ({ children }) => <ul className="my-2.5 list-disc space-y-1 pl-5 marker:text-[var(--lit-teal,#1FA9A2)]">{children}</ul>,
  ol: ({ children }) => <ol className="my-2.5 list-decimal space-y-1 pl-5 marker:font-semibold marker:text-[var(--lit-text-muted,#52677C)]">{children}</ol>,
  li: ({ children }) => <li className="pl-1 leading-[1.65]">{children}</li>,
  strong: ({ children }) => <strong className="font-semibold text-[var(--lit-navy,#0B2545)]">{children}</strong>,
  blockquote: ({ children }) => <blockquote className="my-3 border-l-[3px] border-[var(--lit-teal,#1FA9A2)] pl-3.5 text-[var(--lit-text-muted,#52677C)]">{children}</blockquote>,
  hr: () => <hr className="my-5 border-[var(--lit-border-light,#DFE7EF)]" />,
  table: ({ children }) => (
    <div className="my-3 max-w-full overflow-x-auto rounded-xl border border-[var(--lit-border-light,#DFE7EF)]">
      <table className="w-full border-collapse text-left text-[0.92em]">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border-b border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] px-3 py-2 font-semibold text-[var(--lit-navy,#0B2545)]">{children}</th>,
  td: ({ children }) => <td className="border-b border-[var(--lit-border-light,#DFE7EF)] px-3 py-2 align-top last:border-0">{children}</td>,
};

/** Light-theme markdown for Logic Super Intelligence replies (raw HTML & untrusted external imgs blocked). */
export const LogicMarkdown = memo(function LogicMarkdown({ content }: { content: string }) {
  return (
    <div className="min-w-0 break-words text-[1em] text-[var(--lit-ink,#121826)] [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
      <ReactMarkdown remarkPlugins={[remarkGfm]} components={components} skipHtml>
        {content}
      </ReactMarkdown>
    </div>
  );
});
