"use client";

import React, { useEffect, useRef, useState } from "react";
import localFont from "next/font/local";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CheckCircle2, Download, FileCheck2, Loader2, Lock, LogIn, LogOut, ShieldCheck, Upload, UserRound } from "lucide-react";
import { AgreementSection } from "./AgreementSection";
import "./agreement-print.css";
import type { AgreementClauseSection } from "@/lib/agreements/agreement-catalog";
import type { PartyImageKind } from "@/lib/agreements/party-image";
import { readableDate } from "@/lib/agreements/readable-date";
import { clauseKey, signerGate } from "@/lib/agreements/signing-gate";
import { formatIST } from "@/lib/format/datetime";
import { getClientSupabase } from "@/lib/supabase/client";
import { errorText } from "@/lib/ui/error-text";
import { preparePicture } from "@/lib/ui/picture";
import { sendChange } from "@/lib/ui/send-change";

/** The handwriting that is used for signatures in the PDF. */
const handwriting = localFont({ src: "../../lib/pdf/branded/assets/Caveat.ttf", display: "swap", preload: false });

export interface AgreementView {
  token: string;
  referenceCode: string;
  title: string;
  eyebrow: string;
  subtitle: string;
  effectiveDate: string;
  recipientName: string;
  recipientEmail: string;
  /** Empty for a person who signs for himself or herself. */
  recipientOrg: string;
  recipientRole: string;
  /** The position of the person who represents the company. */
  companyRole: string;
  /** The sentence that the signer confirms, when the usual one does not fit. */
  confirmation?: string;
  clauses: AgreementClauseSection[];
  /** The logos on the agreement, the company's own first. */
  logos: { name: string; src: string }[];
  /** What the second party may add: a logo, a photo, or nothing. */
  pictureKind: PartyImageKind | null;
  /** The picture that was added, as a data address. */
  picture: string | null;
  signed: { name: string; role: string; org: string; at: string; seal: string } | null;
}

const BUTTON = "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl px-4 py-2 text-center text-[13px] font-semibold leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50";
const SKY = `${BUTTON} bg-sky-700 text-white hover:bg-sky-800`;
const PLAIN = `${BUTTON} border border-[#DFE7EF] bg-white text-[#0B2545] hover:border-sky-400 hover:text-sky-800`;
const CARD = "rounded-2xl border border-[#DFE7EF] bg-white p-5 shadow-2xs sm:p-7";
const FIELD = "w-full rounded-xl border border-[#CBD8E4] bg-white px-3.5 py-2.5 text-sm font-normal text-[#121826] outline-none focus:border-sky-500 focus:ring-2 focus:ring-sky-200 disabled:bg-slate-50 disabled:text-[#52677C]";

function Round({ src, name, size = "size-11" }: { src: string; name: string; size?: string }) {
  // The pictures are small and private, so they do not go through the image service.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={name} className={`${size} shrink-0 rounded-full border border-sky-100 bg-white object-contain`} />;
}

export function AgreementSigning({ agreement, currentUserEmail, loginHref }: { agreement: AgreementView; currentUserEmail: string | null; loginHref: string }) {
  const router = useRouter();
  const { clauses, signed, pictureKind } = agreement;
  const waiting = !signed;
  const gate = signerGate(currentUserEmail, agreement.recipientEmail);
  const canSign = waiting && gate === "ok";

  const keys = clauses.map((clause, index) => clauseKey(clause, index));
  const [accepted, setAccepted] = useState<ReadonlySet<string>>(() => new Set());
  const open = keys.filter((key) => !accepted.has(key));
  const [name, setName] = useState(agreement.recipientName);
  const [role, setRole] = useState(agreement.recipientRole);
  const [org, setOrg] = useState(agreement.recipientOrg);
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [savingPicture, setSavingPicture] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);
  const [formInView, setFormInView] = useState(false);
  useEffect(() => {
    if (!canSign || !formRef.current) return;
    const watch = new IntersectionObserver(([entry]) => setFormInView(entry.isIntersecting));
    watch.observe(formRef.current);
    return () => watch.disconnect();
  }, [canSign]);

  const names = [agreement.recipientOrg, agreement.recipientName].filter(Boolean);
  const pdfHref = `/api/agreements/${agreement.token}/pdf`;
  const percent = clauses.length ? Math.round(((clauses.length - open.length) / clauses.length) * 100) : 0;

  function accept(key: string, on: boolean) {
    setAccepted((before) => {
      const next = new Set(before);
      if (on) next.add(key);
      else next.delete(key);
      return next;
    });
  }

  function showNextOpen() {
    if (open.length) document.getElementById(`accept-${keys.indexOf(open[0]) + 1}`)?.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  async function signOut() {
    setSigningOut(true);
    try {
      await getClientSupabase().auth.signOut();
    } finally {
      window.location.href = loginHref;
    }
  }

  async function addPicture(file: File | undefined) {
    if (!file) return;
    setSavingPicture(true);
    try {
      const form = new FormData();
      form.append("image", await preparePicture(file));
      const res = await fetch(`/api/agreements/${agreement.token}/image`, { method: "POST", body: form });
      const answer = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(answer.error || "The picture could not be saved. Please try again.");
      toast.success(pictureKind === "logo" ? "Your logo is now on the agreement." : "Your photo is now on the agreement.");
      router.refresh();
    } catch (error) {
      toast.error(errorText(error, "The picture could not be saved. Please try again."));
    } finally {
      setSavingPicture(false);
    }
  }

  async function removePicture() {
    setSavingPicture(true);
    if (await sendChange(`/api/agreements/${agreement.token}/image`, "DELETE")) {
      toast.success("The picture was removed.");
      router.refresh();
    }
    setSavingPicture(false);
  }

  async function sign(event: React.FormEvent) {
    event.preventDefault();
    if (!canSign || submitting) return;
    if (open.length) {
      toast.error("Please read and accept every section before signing.");
      showNextOpen();
      return;
    }
    if (!confirmed) {
      toast.error("Please tick the confirmation box before signing.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch(`/api/agreements/${agreement.token}/sign`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ signedName: name.trim(), signedRole: role.trim(), signedOrg: org.trim() || "Individual", consentCaptured: true, acceptedClauseIds: keys.filter((key) => accepted.has(key)) }),
      });
      const answer = await res.json().catch(() => ({}));
      // The page only shows a signature that the server has saved.
      if (!res.ok || !answer.ok) throw new Error(answer.error || "The agreement could not be signed. Please try again.");
      toast.success("The agreement is signed. The signed PDF is on its way to your email.");
      router.refresh();
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      toast.error(errorText(error, "The agreement could not be signed. Please check your connection and try again."));
    } finally {
      setSubmitting(false);
    }
  }

  const pictureWord = pictureKind === "logo" ? "Logo" : "Photo";

  return (
    <div className="digital-agreement-sheet mx-auto flex max-w-3xl flex-col gap-5">
      <header className={CARD}>
        <div className="flex flex-col gap-4 border-b border-[#DFE7EF] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <div className="flex shrink-0 items-center gap-1.5">
              {agreement.logos.map((logo) => <Round key={logo.name} src={logo.src} name={logo.name} />)}
              {agreement.picture ? <Round src={agreement.picture} name={agreement.recipientOrg || agreement.recipientName} /> : null}
            </div>
            <div className="min-w-0 flex-1 basis-52">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-sky-700">{agreement.eyebrow}</p>
              <h1 className="text-lg font-bold tracking-tight text-[#0B2545] [overflow-wrap:anywhere] sm:text-xl">{agreement.title}</h1>
            </div>
          </div>
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <a href={pdfHref} className={`${PLAIN} no-print`}><Download aria-hidden className="size-4" />Download PDF</a>
            <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${signed ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-sky-200 bg-sky-50 text-sky-800"}`}>{signed ? "Digitally Signed" : "Awaiting Signature"}</span>
          </div>
        </div>
        <div className="mt-4 grid gap-4 rounded-xl bg-sky-50/60 p-4 text-[13px] text-[#334155] sm:grid-cols-2">
          <div className="min-w-0">
            <p className="font-semibold text-[#0B2545]">Reference and Effective Date</p>
            <p className="mt-0.5 font-mono text-xs [overflow-wrap:anywhere]">{agreement.referenceCode}</p>
            <p className="mt-0.5">{readableDate(agreement.effectiveDate)}</p>
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-[#0B2545]">Addressed To</p>
            <p className="mt-0.5 [overflow-wrap:anywhere]">{agreement.recipientName}{agreement.recipientOrg ? `, ${agreement.recipientOrg}` : ""}</p>
            <p className="mt-0.5 text-[#52677C] [overflow-wrap:anywhere]">{agreement.recipientEmail}</p>
          </div>
        </div>
      </header>

      {!waiting ? null : gate === "ok" ? (
        <div role="status" className="no-print flex flex-col gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 text-[13px] text-emerald-950 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-start gap-2.5">
            <ShieldCheck aria-hidden className="mt-0.5 size-4 shrink-0 text-emerald-700" />
            <p className="min-w-0 leading-relaxed [overflow-wrap:anywhere]"><strong>Your account matches this agreement.</strong> You are signed in as <strong>{currentUserEmail}</strong>. Read and accept each section, then sign at the end.</p>
          </div>
          <span className="w-fit shrink-0 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900">Verified Signer</span>
        </div>
      ) : (
        <div role="alert" className="no-print flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-[13px] text-amber-950 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="flex min-w-0 items-start gap-3">
            <Lock aria-hidden className="mt-0.5 size-5 shrink-0 text-amber-700" />
            <div className="min-w-0">
              <p className="text-sm font-bold">Sign In to Sign This Agreement</p>
              <p className="mt-1 leading-relaxed text-amber-900 [overflow-wrap:anywhere]">
                {gate === "wrong_account" ? <>You are signed in as <strong>{currentUserEmail}</strong>. Only <strong>{agreement.recipientEmail}</strong> can sign this agreement.</> : <>Please sign in with <strong>{agreement.recipientEmail}</strong>. Only this email address can sign.</>}
              </p>
            </div>
          </div>
          {gate === "wrong_account" ? (
            <button type="button" onClick={() => void signOut()} disabled={signingOut} className={`${BUTTON} shrink-0 bg-amber-700 text-white hover:bg-amber-800`}>
              {signingOut ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <LogOut aria-hidden className="size-4" />}Sign out and change account
            </button>
          ) : (
            <a href={loginHref} className={`${BUTTON} shrink-0 bg-amber-700 text-white hover:bg-amber-800`}><LogIn aria-hidden className="size-4" />Sign in with Email</a>
          )}
        </div>
      )}

      <div className={CARD}>
        <div className="mb-5 flex flex-col gap-1 border-b border-[#DFE7EF] pb-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <p className="min-w-0 text-[13px] leading-relaxed text-[#334155]">{agreement.subtitle}</p>
          <span className="shrink-0 text-xs text-[#52677C]">Laws of India, Coimbatore</span>
        </div>
        <div className="flex flex-col gap-7">
          {clauses.map((clause, index) => {
            const key = keys[index];
            const on = accepted.has(key);
            return (
              <div key={key} className="agreement-clause-card flex flex-col gap-2.5">
                <AgreementSection clause={clause} names={names} />
                {waiting ? (
                  <label id={`accept-${index + 1}`} className={`no-print flex scroll-mt-28 items-center gap-3 rounded-xl border px-3.5 py-3 text-[13px] font-semibold transition-colors ${on ? "border-emerald-300 bg-emerald-50 text-emerald-900" : "border-sky-200 bg-sky-50/70 text-[#0B2545]"} ${canSign ? "cursor-pointer hover:border-sky-400" : "cursor-not-allowed opacity-60"}`}>
                    <input type="checkbox" checked={on} disabled={!canSign || submitting} onChange={(e) => accept(key, e.target.checked)} className="size-4 shrink-0 accent-sky-700" />
                    <span>I have read section {index + 1} and accept it.</span>
                    {on ? <CheckCircle2 aria-hidden className="ml-auto size-4 shrink-0 text-emerald-600" /> : null}
                  </label>
                ) : null}
              </div>
            );
          })}
        </div>
      </div>

      {signed ? (
        <div className="agreement-audit-certificate rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 text-[13px] text-emerald-950 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-start gap-3">
              <CheckCircle2 aria-hidden className="mt-0.5 size-5 shrink-0 text-emerald-700" />
              <div className="min-w-0">
                <h2 className="text-sm font-bold">Agreement Signed</h2>
                <p className="mt-1 leading-relaxed">Signed by <strong>{signed.name}</strong>, {signed.role}{signed.org && signed.org !== "Individual" ? `, ${signed.org}` : ""}, on {formatIST(signed.at, "datetime")}.</p>
                <p className="mt-1.5 text-xs">Seal (SHA-256): <span className="break-all font-mono">{signed.seal}</span>{" "}<a href={`/verify?hash=${signed.seal}`} className="no-print font-semibold underline underline-offset-2">Check this seal</a></p>
              </div>
            </div>
            <a href={pdfHref} className={`${BUTTON} no-print shrink-0 bg-emerald-700 text-white hover:bg-emerald-800`}><Download aria-hidden className="size-4" />Download PDF</a>
          </div>
        </div>
      ) : (
        <form ref={formRef} onSubmit={sign} className={`${CARD} no-print flex scroll-mt-4 flex-col gap-5`}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#DFE7EF] pb-3">
            <h2 className="flex items-center gap-2 text-sm font-bold text-[#0B2545]"><ShieldCheck aria-hidden className="size-4 text-sky-600" />Your Signature</h2>
            <span className={`inline-flex min-w-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold [overflow-wrap:anywhere] ${gate === "ok" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-900"}`}>
              {gate === "ok" ? <><CheckCircle2 aria-hidden className="size-3.5 shrink-0" />Verified: {currentUserEmail}</> : <><Lock aria-hidden className="size-3.5 shrink-0" />Locked: Sign-in required</>}
            </span>
          </div>

          {pictureKind ? (
            <div className="flex flex-col gap-4 rounded-2xl border border-sky-100 bg-sky-50/50 p-4 text-[13px] sm:flex-row sm:items-center sm:justify-between sm:p-5">
              <div className="flex min-w-0 items-center gap-4">
                {agreement.picture ? <Round src={agreement.picture} name={`Your ${pictureWord.toLowerCase()}`} size="size-16" /> : (
                  <span aria-hidden className="flex size-16 shrink-0 items-center justify-center rounded-full border border-dashed border-sky-300 bg-white text-sky-600">{pictureKind === "logo" ? <Upload className="size-5" /> : <UserRound className="size-6" />}</span>
                )}
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[#0B2545]">Your {pictureWord} {agreement.picture ? null : <span className="font-normal text-[#52677C]">(Optional)</span>}</p>
                  <p className="mt-0.5 leading-relaxed text-[#334155]">{agreement.picture ? `This ${pictureWord.toLowerCase()} is on every page of the PDF.` : pictureKind === "logo" ? "Your company's logo appears on every page of the PDF." : "Your round profile photo appears on every page of the PDF."}</p>
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <label className={`${PLAIN} ${canSign && !savingPicture ? "cursor-pointer focus-within:ring-2 focus-within:ring-sky-500" : "pointer-events-none opacity-50"}`}>
                  {savingPicture ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Upload aria-hidden className="size-4" />}
                  {savingPicture ? "Saving" : `${agreement.picture ? "Replace" : "Upload"} ${pictureWord}`}
                  <input type="file" accept="image/*" disabled={!canSign || savingPicture} className="sr-only" onChange={(e) => { void addPicture(e.target.files?.[0]); e.target.value = ""; }} />
                </label>
                {agreement.picture ? <button type="button" onClick={() => void removePicture()} disabled={!canSign || savingPicture} className={`${BUTTON} text-[#52677C] hover:text-red-700`}>Remove</button> : null}
              </div>
            </div>
          ) : null}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="flex flex-col gap-1.5 text-[13px] font-medium text-[#0B2545]">Full Legal Name
              <input required minLength={2} maxLength={120} autoComplete="name" disabled={!canSign} value={name} onChange={(e) => setName(e.target.value)} className={FIELD} />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] font-medium text-[#0B2545]">Position
              <input required minLength={2} maxLength={120} disabled={!canSign} value={role} onChange={(e) => setRole(e.target.value)} className={FIELD} />
            </label>
            <label className="flex flex-col gap-1.5 text-[13px] font-medium text-[#0B2545] sm:col-span-2">Organisation (Optional)
              <input maxLength={160} autoComplete="organization" disabled={!canSign} value={org} onChange={(e) => setOrg(e.target.value)} className={FIELD} />
            </label>
          </div>

          {name.trim() ? (
            <div className="rounded-2xl border border-sky-200 bg-gradient-to-br from-sky-50 via-white to-sky-50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-sky-100 pb-2.5">
                <p className="text-xs font-bold text-[#0B2545]">Preview of your signature on the PDF</p>
                <span className="rounded-full border border-sky-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-sky-800">Section 10A, IT Act, 2000</span>
              </div>
              <div className="flex flex-col gap-4 pt-4 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0 flex-1">
                  <p className={`${handwriting.className} select-none text-4xl leading-snug text-black [overflow-wrap:anywhere] sm:text-5xl`}>{name}</p>
                  <div aria-hidden className="mt-2 h-0.5 w-full max-w-56 bg-gradient-to-r from-[#0B2545] via-[#0B2545]/60 to-transparent" />
                  <p className="mt-1.5 text-xs font-medium text-[#334155] [overflow-wrap:anywhere]">{[role, org].filter((x) => x.trim()).join(", ")}</p>
                </div>
                <p className="rounded-xl border border-sky-100 bg-white p-3 text-xs leading-relaxed text-[#334155] sm:max-w-xs">When you sign, the time, your IP address and your device are saved, the text is sealed with a SHA-256 code, and you receive the signed PDF by email.</p>
              </div>
            </div>
          ) : null}

          <label className={`flex items-start gap-3 text-[13px] leading-relaxed text-[#334155] ${canSign ? "cursor-pointer" : "opacity-60"}`}>
            <input type="checkbox" checked={confirmed} disabled={!canSign} onChange={(e) => setConfirmed(e.target.checked)} className="mt-1 size-4 shrink-0 accent-sky-700" />
            <span>{agreement.confirmation ?? "I confirm that I have read the entire agreement, that I am authorised to sign it for myself or my organisation, and that I agree to be legally bound under Section 10A of the Information Technology Act, 2000."}</span>
          </label>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs leading-relaxed text-[#52677C]">Issued by <strong className="text-[#0B2545]">Vikash Saravanan</strong>, {agreement.companyRole}, Logic Intelligence Technologies
              {canSign ? <strong className={`mt-1 block ${open.length ? "text-amber-800" : "text-emerald-700"}`}>{clauses.length - open.length} of {clauses.length} sections accepted</strong> : null}
              {canSign && open.length ? <button type="button" onClick={showNextOpen} className="mt-1 font-semibold text-sky-700 underline underline-offset-2 hover:text-sky-900">Show the next open section</button> : null}
            </p>
            {gate === "ok" ? (
              <button type="submit" disabled={submitting || !confirmed || open.length > 0} aria-busy={submitting} className={`${SKY} min-h-11 shrink-0 px-6`}>
                {submitting ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <FileCheck2 aria-hidden className="size-4" />}{submitting ? "Signing" : "Sign the Agreement"}
              </button>
            ) : gate === "sign_in" ? (
              <a href={loginHref} className={`${BUTTON} min-h-11 shrink-0 bg-amber-700 px-6 text-white hover:bg-amber-800`}><Lock aria-hidden className="size-4" />Sign in to Sign</a>
            ) : null}
          </div>
        </form>
      )}
      {/* Stays at the bottom of the screen while reading, and makes room as soon as the signature form is in view. */}
      {canSign && !formInView ? (
        <div className="no-print fixed inset-x-0 bottom-0 z-40 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">
          <div className="mx-auto max-w-3xl rounded-2xl border border-sky-200 bg-white px-4 py-3 shadow-lg">
            <div className="flex items-center justify-between gap-3 text-[13px]">
              <p className="font-semibold text-[#0B2545]" aria-live="polite">{clauses.length - open.length} of {clauses.length} sections accepted</p>
              <button type="button" onClick={open.length ? showNextOpen : () => formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })} className={`shrink-0 font-semibold underline underline-offset-2 ${open.length ? "text-sky-700 hover:text-sky-900" : "text-emerald-700 hover:text-emerald-900"}`}>{open.length ? "Next open section" : "Go to signature"}</button>
            </div>
            <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-sky-100"><div className="h-full rounded-full bg-sky-500 transition-[width]" style={{ width: `${percent}%` }} /></div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
