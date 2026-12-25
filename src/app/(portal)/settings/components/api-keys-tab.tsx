"use client";

import { sendChange } from "@/lib/ui/send-change";
import { useState } from "react";
import { ExternalLink, KeyRound, Loader2, RefreshCw, Trash2 } from "lucide-react";
import { BYOK_PROVIDERS, type ByokProviderId } from "@/config/logic-ai";
import { Panel, buttonClass, ghostButtonClass, inputClass } from "./settings-ui";

export type SavedKey = { provider: ByokProviderId; last4: string; status: string; models: string[]; last_used_at: string | null };

export function ApiKeysTab({ initialKeys, configured }: { initialKeys: SavedKey[]; configured: boolean }) {
  const [keys, setKeys] = useState<SavedKey[]>(initialKeys);
  const [provider, setProvider] = useState<ByokProviderId>("openai");
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "err"; text: string } | null>(null);
  const meta = BYOK_PROVIDERS.find((p) => p.id === provider)!;

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy("add");
    setMessage(null);
    const res = await fetch("/api/settings/keys", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ provider, apiKey: value.trim() }) });
    const json = (await res.json().catch(() => ({}))) as { error?: string; last4?: string; models?: string[] };
    setBusy(null);
    if (!res.ok) return setMessage({ tone: "err", text: json.error ?? "Could not save the key." });
    setValue("");
    setKeys((k) => [...k.filter((x) => x.provider !== provider), { provider, last4: json.last4 ?? "", status: "valid", models: json.models ?? [], last_used_at: null }]);
    setMessage({ tone: "ok", text: `${meta.label} key saved. ${json.models?.length ?? 0} models are now in the Logic Super Intelligence model menu.` });
  };

  const test = async (p: ByokProviderId) => {
    setBusy(`test:${p}`);
    const res = await fetch(`/api/settings/keys/${p}`, { method: "POST" });
    const json = (await res.json().catch(() => ({}))) as { ok?: boolean; status?: string; models?: string[]; error?: string };
    setBusy(null);
    setKeys((k) => k.map((x) => (x.provider === p ? { ...x, status: json.status ?? x.status, models: json.models ?? x.models } : x)));
    setMessage(json.ok ? { tone: "ok", text: "The key works." } : { tone: "err", text: json.error ?? "Test failed." });
  };

  const remove = async (p: ByokProviderId) => {
    setBusy(`del:${p}`);
    const removed = await sendChange(`/api/settings/keys/${p}`, "DELETE");
    setBusy(null);
    if (removed) setKeys((k) => k.filter((x) => x.provider !== p));
  };

  return (
    <div className="space-y-6">
      <Panel
        title="Use your own AI provider"
        description="Paste a key from OpenAI, Anthropic (Claude), Google Gemini, NVIDIA or Groq to chat with their models in Logic Super Intelligence. Messages sent with your key don't count towards your daily Logic Super Intelligence messages; your provider bills you for them."
      >
        <form onSubmit={(e) => void add(e)} className="space-y-4 px-5 py-5 sm:px-6">
          <div className="grid gap-4 sm:grid-cols-[200px_1fr]">
            <div>
              <label htmlFor="provider" className="mb-1.5 block text-[13px] font-medium">Provider</label>
              <select id="provider" value={provider} onChange={(e) => setProvider(e.target.value as ByokProviderId)} className={inputClass}>
                {BYOK_PROVIDERS.map((p) => (
                  <option key={p.id} value={p.id}>{p.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="apiKey" className="mb-1.5 block text-[13px] font-medium">API key</label>
              <input id="apiKey" type="password" autoComplete="off" spellCheck={false} value={value} onChange={(e) => setValue(e.target.value)} placeholder={meta.keyHint} className={`${inputClass} font-mono`} />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <a href={meta.consoleUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--lit-blue)] hover:underline">
              Get a {meta.label} key <ExternalLink className="h-3 w-3" />
            </a>
            <button type="submit" disabled={!configured || value.trim().length < 16 || busy === "add"} className={buttonClass}>
              {busy === "add" ? <Loader2 className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />} Check and save
            </button>
          </div>
          {!configured ? <p className="text-[12.5px] text-amber-700">Saving keys is temporarily unavailable.</p> : null}
          {message ? <p role="status" className={`rounded-xl px-3 py-2 text-[13px] ${message.tone === "ok" ? "bg-emerald-50 text-emerald-800" : "bg-red-50 text-red-700"}`}>{message.text}</p> : null}
          <p className="text-[12px] leading-relaxed text-[var(--lit-text-muted)]">
            We check the key with the provider, then store it encrypted (AES-256). It is never shown again; only its last four characters are. Only you can use it, only for your own Logic Super Intelligence chats. Remove it here at any time.
          </p>
        </form>
      </Panel>

      <Panel title="Saved keys">
        {keys.length === 0 ? (
          <p className="px-5 py-5 text-[13px] text-[var(--lit-text-muted)] sm:px-6">No keys saved yet.</p>
        ) : (
          keys.map((k) => {
            const label = BYOK_PROVIDERS.find((p) => p.id === k.provider)?.label ?? k.provider;
            return (
              <div key={k.provider} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div className="min-w-0">
                  <p className="text-[14px] font-medium">
                    {label} <span className="ml-1 font-mono text-[12.5px] text-[var(--lit-text-muted)]">••••{k.last4}</span>
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-[var(--lit-text-muted)]">
                    <span className={k.status === "invalid" ? "font-semibold text-red-600" : "text-emerald-700"}>{k.status === "invalid" ? "Rejected by provider" : "Working"}</span>
                    {` · ${k.models.length} models`}
                    {k.last_used_at ? ` · last used ${new Date(k.last_used_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : ""}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button type="button" onClick={() => void test(k.provider)} disabled={!!busy} className={ghostButtonClass}>
                    {busy === `test:${k.provider}` ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />} Test
                  </button>
                  <button type="button" onClick={() => void remove(k.provider)} disabled={!!busy} className={`${ghostButtonClass} !text-red-600`}>
                    {busy === `del:${k.provider}` ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trash2 className="h-4 w-4" />} Remove
                  </button>
                </div>
              </div>
            );
          })
        )}
      </Panel>
    </div>
  );
}
