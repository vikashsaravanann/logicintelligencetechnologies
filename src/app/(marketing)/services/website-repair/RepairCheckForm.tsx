"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, CheckCircle2, ImagePlus, Loader2, Send, X } from "lucide-react";
import { AlreadySent } from "@/components/shared/AlreadySent";
import { BUILT, CODE, DOMAIN, HOST, needsDomain } from "@/config/website-intake";
import { REPLY_TIME } from "@/config/reply-times";
import { rememberSent, sentOn, useSentState } from "@/lib/forms/sent-forms";
import { errorText } from "@/lib/ui/error-text";

export interface RepairChoice { slug: string; problem: string; price: string; usd: string; time: string }
const INPUT = "w-full rounded-xl border border-[#DFE7EF] bg-[#F8FAFC] px-4 py-2.5 text-sm text-[#121826] outline-none focus:border-[#1565C0] focus:bg-white";
const LABEL = "mb-1.5 block text-xs font-semibold text-[#121826]";
const COUNTRIES = { IN: "India", GB: "United Kingdom", US: "United States", CA: "Canada", AU: "Australia", NZ: "New Zealand", IE: "Ireland", AE: "United Arab Emirates", SG: "Singapore", MY: "Malaysia", LK: "Sri Lanka", ZZ: "Another country" };
const MAX_FILES = 3, MAX_BYTES = 25 * 1024 * 1024;

/** Everything that we need to look at a website and to name the price. No access and no password: that comes only after a yes. */
export function RepairCheckForm({ choices }: { choices: RepairChoice[] }) {
  const [problem, setProblem] = useState("other");
  const [country, setCountry] = useState("IN");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [another, setAnother] = useState(false);
  const { entry: earlier, state: answer } = useSentState("repair");
  const known = choices.find((c) => c.slug === problem);

  const add = (list: FileList | null) => {
    const good = [...(list ?? [])].filter((f) => /^(image\/(jpeg|png|webp)|video\/(mp4|webm|quicktime))$/.test(f.type) && f.size <= MAX_BYTES);
    if (good.length < (list?.length ?? 0)) setError("Please choose pictures (JPG, PNG) or short videos (MP4) up to 25 MB."); else setError(null);
    setFiles((old) => [...old, ...good].slice(0, MAX_FILES));
  };
  /** Straight from the browser into our private folder. */
  const upload = async (f: File): Promise<string> => {
    const place = (await fetch("/api/repair-files", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ type: f.type, size: f.size }) }).then((r) => r.json()).catch(() => null)) as { ok: boolean; name?: string; url?: string; error?: string } | null;
    if (!place?.ok || !place.url) throw new Error(place?.error ?? "The file could not be sent. Please try again, or send the form without it.");
    const sent = await fetch(place.url, { method: "PUT", headers: { "content-type": f.type }, body: f }).catch(() => null);
    if (!sent?.ok) throw new Error(`“${f.name}” could not be sent. Please try again, or send the form without it.`);
    return place.name!;
  };
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (busy) return;
    const f = new FormData(e.currentTarget), text = (k: string) => String(f.get(k) ?? "").trim();
    setError(null);
    try {
      const names: string[] = [];
      for (const [i, file] of files.entries()) { setBusy(`Sending file ${i + 1} of ${files.length}`); names.push(await upload(file)); }
      setBusy("Sending");
      const res = await fetch("/api/contact", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: text("fullName"), email: text("email"), phone: text("phone"), companyName: text("companyName"), pageUrl: window.location.pathname,
          intake: { url: text("url"), problem, what: text("what"), steps: text("steps"), since: text("since"), error: text("error"), files: names, country, built: text("built") || undefined, host: text("host") || undefined, code: text("code") || undefined, domain: text("domain") || undefined, needBy: text("needBy"), approver: text("approver") },
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { success?: boolean; message?: string; leadId?: string };
      if (!res.ok || !data.success) throw new Error(data.message || "This could not be sent. Please try again.");
      rememberSent("repair", { id: data.leadId, until: new Date(Date.now() + 3 * 86_400_000).toISOString() });
      setDone(text("email"));
    } catch (x) {
      setError(errorText(x, "Something went wrong. Please try again."));
    }
    setBusy(null);
  };

  if (done) {
    return (
      <div role="status" className="space-y-3 rounded-3xl border border-emerald-200 bg-emerald-50/70 p-8 text-center sm:p-10">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" aria-hidden />
        <h3 className="text-xl font-bold text-[#0B2545]">We have it, thank you</h3>
        <p className="mx-auto max-w-lg text-sm leading-relaxed text-[#475569]">We look at your website now. You get a picture of the fault, the work, the time and the fixed price {REPLY_TIME.enquiry}, by email to {done}. Nothing is repaired and nothing costs money before your yes.</p>
      </div>
    );
  }
  if (earlier && answer === "waiting" && !another) {
    return <AlreadySent title="We are looking at your website" onOther={() => setAnother(true)} otherLabel="Report another fault"><p>You wrote to us on {sentOn(earlier)}. We answer {REPLY_TIME.enquiry}. You do not need to send it again.</p></AlreadySent>;
  }
  const area = (name: string, title: string, hint: string, o: { rows?: number; required?: boolean; max: number }) => <div className="sm:col-span-2"><label htmlFor={`rc-${name}`} className={LABEL}>{title}</label><textarea id={`rc-${name}`} name={name} rows={o.rows ?? 2} required={o.required} minLength={o.required ? 5 : undefined} maxLength={o.max} placeholder={hint} className={INPUT} /></div>;
  const line = (name: string, title: string, o: { hint?: string; type?: string; required?: boolean; max?: number; auto?: string; mode?: "tel" | "email" | "url" } = {}) => <div><label htmlFor={`rc-${name}`} className={LABEL}>{title}</label><input id={`rc-${name}`} name={name} type={o.type ?? "text"} required={o.required} maxLength={o.type === "date" ? undefined : o.max ?? 160} placeholder={o.hint} autoComplete={o.auto} inputMode={o.mode} className={INPUT} /></div>;
  const pick = (name: string, title: string, options: Record<string, string>) => <div><label htmlFor={`rc-${name}`} className={LABEL}>{title}</label><select id={`rc-${name}`} name={name} defaultValue="unknown" className={INPUT}>{Object.entries(options).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>;
  const head = (n: number, title: string) => <legend className="mb-4 w-full text-center text-base font-bold text-[#0B2545]"><span aria-hidden className="mr-2 inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#E3F2FD] text-xs font-bold text-[#1565C0]">{n}</span>{title}</legend>;

  return (
    <form onSubmit={(e) => void submit(e)} className="rounded-3xl border border-[#DFE7EF] bg-white p-5 shadow-xs sm:p-10">
      <fieldset disabled={!!busy} className="space-y-10">
        <fieldset>
          {head(1, "What is wrong?")}
          <div className="grid gap-4 sm:grid-cols-2">
            {line("url", "Address of your website *", { hint: "www.yourshop.in", required: true, max: 400, auto: "url", mode: "url" })}
            <div><label htmlFor="rc-problem" className={LABEL}>Which fault fits best?</label><select id="rc-problem" value={problem} onChange={(e) => setProblem(e.target.value)} className={INPUT}><option value="other">Something else, or I am not sure</option>{choices.map((c) => <option key={c.slug} value={c.slug}>{c.problem}</option>)}</select></div>
            {known ? <p role="status" className="rounded-2xl border border-[#BFE3FA] bg-[#EAF6FF] px-4 py-3 text-center text-sm leading-relaxed text-[#0B2545] sm:col-span-2">Price from our list: <strong>{country === "IN" ? known.price : known.usd}</strong>. {known.time}. We look at your website first and confirm the price in writing.</p> : null}
            {area("what", "What is broken? *", "For example: the green call button calls a wrong number.", { required: true, max: 1500, rows: 3 })}
            {area("steps", "How can we see it ourselves?", "For example: open the page on a phone, tap the menu, then “Contact”.", { max: 1000 })}
            {line("since", "Since when?", { hint: "For example: since last week, after an update", max: 120 })}
            {line("error", "Is there an error text?", { hint: "Copy it word for word", max: 600 })}
            <div className="sm:col-span-2">
              <span className={LABEL}>Pictures or a short recording (up to {MAX_FILES})</span>
              <label className="flex min-h-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#B8C7D6] bg-[#F8FAFC] px-4 py-4 text-center text-sm text-[#52677C] focus-within:border-[#1565C0] hover:border-[#1565C0]"><ImagePlus className="h-5 w-5 text-[#1565C0]" aria-hidden />{files.length >= MAX_FILES ? "Three files are chosen" : "Choose a file"}<input type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" multiple disabled={files.length >= MAX_FILES} onChange={(e) => { add(e.target.files); e.target.value = ""; }} className="sr-only" /></label>
              {files.length ? <ul className="mt-2 space-y-1.5">{files.map((f, i) => <li key={`${f.name}-${i}`} className="flex items-center justify-between gap-3 rounded-xl border border-[#DFE7EF] px-3 py-1.5 text-sm"><span className="min-w-0 truncate">{f.name}</span><button type="button" onClick={() => setFiles(files.filter((_, x) => x !== i))} aria-label={`Remove ${f.name}`} className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg hover:bg-[#F1F5F9]"><X className="h-4 w-4" aria-hidden /></button></li>)}</ul> : null}
            </div>
          </div>
        </fieldset>
        <fieldset>
          {head(2, "About the website")}
          <p className="-mt-2 mb-4 text-center text-sm text-[#52677C]">You do not know something? Leave it as it is, we find it out.</p>
          <div className="grid gap-4 sm:grid-cols-2">
            {pick("built", "Built with", BUILT)}{pick("host", "Hosted at", HOST)}{pick("code", "Where are the files?", CODE)}
            {needsDomain(problem) ? pick("domain", "Who can change the address (domain)?", DOMAIN) : null}
            {line("needBy", "Do you need it by a certain day?", { type: "date" })}
            {line("approver", "Who says OK when it is finished?", { hint: "Your name, if it is you", max: 120 })}
          </div>
        </fieldset>
        <fieldset>
          {head(3, "Where do we send the price?")}
          <div className="grid gap-4 sm:grid-cols-2">
            {line("fullName", "Your name *", { required: true, max: 120, auto: "name" })}
            {line("companyName", "Business", { max: 160, auto: "organization" })}
            {line("email", "Email *", { type: "email", required: true, max: 254, auto: "email", mode: "email" })}
            {line("phone", "Phone or WhatsApp", { type: "tel", max: 40, auto: "tel", mode: "tel", hint: "+91" })}
            <div className="sm:col-span-2"><label htmlFor="rc-country" className={LABEL}>Country</label><select id="rc-country" value={country} onChange={(e) => setCountry(e.target.value)} className={INPUT}>{Object.entries(COUNTRIES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></div>
          </div>
        </fieldset>
      </fieldset>
      {error ? <p role="alert" className="mt-6 flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-center text-sm text-rose-800"><AlertCircle className="h-4 w-4 shrink-0" aria-hidden />{error}</p> : null}
      <div className="mt-8 text-center">
        <button type="submit" disabled={!!busy} aria-busy={!!busy} className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#121826] px-8 py-3 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-[#1E293B] disabled:opacity-60 sm:w-auto sm:min-w-[320px]">{busy ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}<span>{busy ?? "Please look at my website"}</span></button>
        <p className="mx-auto mt-3 max-w-xl text-xs leading-relaxed text-[#52677C]">We look only at what every visitor sees. Please never send a password. How we use your details stands in our <Link href="/privacy" className="underline underline-offset-2">privacy policy</Link>.</p>
      </div>
    </form>
  );
}
