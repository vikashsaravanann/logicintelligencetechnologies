"use client";

import { useState } from "react";
import { Check, Copy, Terminal } from "lucide-react";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/esm/styles/prism";

export default function CodeBlock({ language, code }: { language: string; code: string }) {
  const [copied, setCopied] = useState(false);
  const isPrompt = /^(prompt|cli-prompt|ai-prompt)$/i.test(language.trim());
  const displayLang = isPrompt ? "CLI / AI Prompt (Ready to Paste)" : language;
  const syntaxLang = isPrompt ? "markdown" : language;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  }

  return (
    <div className={`relative my-2.5 min-w-0 max-w-full rounded-xl overflow-hidden border ${isPrompt ? "border-sky-400/35 bg-[#09152B] shadow-md" : "border-white/10 bg-[#0b1220]"}`}>
      {/* Header bar */}
      <div className={`flex items-center justify-between px-3.5 py-2 border-b ${isPrompt ? "border-sky-400/20 bg-gradient-to-r from-[#0C2144] to-[#111D3B]" : "border-white/[0.07] bg-[#0A1530]/30"}`}>
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-sky-300 select-none">
          {isPrompt ? <Terminal className="w-3.5 h-3.5 text-sky-400" aria-hidden /> : null}
          {displayLang}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? "Copied" : isPrompt ? "Copy prompt" : "Copy code"}
          className={`flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider transition-colors ${
            isPrompt ? "rounded-full bg-white/10 px-2.5 py-1 text-sky-100 hover:bg-white/20" : "text-zinc-400 hover:text-white"
          }`}
        >
          {copied ? (
            <>
              <Check className="w-3 h-3 text-cyan-400" />
              <span className="text-cyan-400">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3 h-3" />
              {isPrompt ? "Copy Prompt" : "Copy"}
            </>
          )}
        </button>
      </div>
      {/* Code */}
      <SyntaxHighlighter
        language={syntaxLang}
        style={oneDark}
        showLineNumbers
        wrapLines
        wrapLongLines
        lineNumberStyle={{
          minWidth: "2.4em",
          paddingRight: "1em",
          color: "rgba(255,255,255,0.2)",
          userSelect: "none",
          fontSize: 11,
        }}
        PreTag="div"
        codeTagProps={{ style: { whiteSpace: "pre-wrap", wordBreak: "break-word" } }}
        customStyle={{
          margin: 0,
          borderRadius: 0,
          fontSize: 12,
          background: "transparent",
          overflowX: "hidden",
          whiteSpace: "pre-wrap",
          wordBreak: "break-word",
          padding: "0.85rem 0.85rem 0.85rem 0",
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}
