"use client";

import { errorText } from "@/lib/ui/error-text";
import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, Camera, Loader2, LogOut, Trash2 } from "lucide-react";
import { reloadAccount } from "@/lib/auth/use-account";
import { getClientSupabase } from "@/lib/supabase/client";
import { updateProfile } from "../actions";
import { CopyField } from "./copy-field";
import { Panel, Row, SaveStatus, buttonClass, ghostButtonClass, inputClass } from "./settings-ui";

const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];

export type AccountTabProps = {
  userId: string;
  email: string;
  emailVerified: boolean;
  memberSince: string | null;
  fullName: string;
  callMe: string;
  companyName: string;
  phoneNumber: string;
  customPhotoUrl: string | null;
  providerPhotoUrl: string | null;
  linkedProviders?: string[];
};

type SaveState = "idle" | "saving" | "saved" | "error";

/**
 * Settings › Account, laid out like Claude's: a profile card (photo, name, what
 * Logic Super Intelligence calls you, company, phone) and an account card with
 * email, sign-out everywhere, account deletion and the account ID.
 */
export function AccountTab(props: AccountTabProps) {
  const router = useRouter();
  const initial = { fullName: props.fullName, callMe: props.callMe, companyName: props.companyName, phoneNumber: props.phoneNumber };
  const [form, setForm] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [state, setState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);

  const dirty = (Object.keys(form) as (keyof typeof form)[]).some((k) => form[k].trim() !== saved[k].trim());
  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!form.fullName.trim()) {
      setState("error");
      setError("Please enter your full name.");
      return;
    }
    setState("saving");
    setError(null);
    try {
      const fd = new FormData();
      fd.set("fullName", form.fullName.trim());
      fd.set("companyName", form.companyName.trim());
      fd.set("phoneNumber", form.phoneNumber.trim());
      const [profile, settings] = await Promise.all([
        updateProfile(fd),
        form.callMe.trim() !== saved.callMe.trim()
          ? fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ai_profile: { callMe: form.callMe.trim() } }) })
          : Promise.resolve(null),
      ]);
      if (!profile.success) throw new Error(profile.error || "Could not save your profile.");
      if (settings && !settings.ok) throw new Error("Your profile was saved, but the name Logic Super Intelligence uses was not. Please try again.");
      setSaved(form);
      setState("saved");
      reloadAccount();
      router.refresh();
      setTimeout(() => setState((s) => (s === "saved" ? "idle" : s)), 1800);
    } catch (err) {
      setState("error");
      setError(errorText(err, "Could not save. Please try again."));
    }
  }

  return (
    <div className="space-y-6">
      <form onSubmit={save} noValidate>
        <Panel
          title="Profile"
          description="How you appear across Logic Intelligence Technologies and in Logic Super Intelligence."
          footer={
            <div className="flex flex-wrap items-center justify-end gap-3">
              <SaveStatus state={state} error={error} />
              {dirty ? (
                <button type="button" onClick={() => { setForm(saved); setState("idle"); setError(null); }} className={ghostButtonClass}>
                  Cancel
                </button>
              ) : null}
              <button type="submit" disabled={!dirty || state === "saving"} className={buttonClass}>
                {state === "saving" ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Save changes
              </button>
            </div>
          }
        >
          <div className="space-y-5 px-5 py-5 sm:px-6">
            <div className="flex items-end gap-4">
              <ProfilePhoto customUrl={props.customPhotoUrl} providerUrl={props.providerPhotoUrl} name={form.fullName || props.email} onError={setPhotoError} />
              <div className="min-w-0 flex-1">
                <label htmlFor="account-full-name" className="mb-1.5 block text-[13px] font-medium text-[var(--lit-ink,#121826)]">Full name</label>
                <input id="account-full-name" autoComplete="name" maxLength={120} required value={form.fullName} onChange={set("fullName")} placeholder="Your full name" className={inputClass} />
              </div>
            </div>
            {photoError ? <p role="alert" className="-mt-2 text-[12px] text-red-600">{photoError}</p> : <p className="-mt-2 text-[12px] text-[var(--lit-text-muted,#52677C)]">Click the photo to change it · JPG, PNG or WebP, up to 2 MB</p>}

            <div>
              <label htmlFor="account-call-me" className="mb-1.5 block text-[13px] font-medium text-[var(--lit-ink,#121826)]">What should Logic Super Intelligence call you?</label>
              <input id="account-call-me" maxLength={60} value={form.callMe} onChange={set("callMe")} placeholder={form.fullName.split(" ")[0] || "e.g. Vikash"} className={inputClass} />
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label htmlFor="account-company" className="mb-1.5 block text-[13px] font-medium text-[var(--lit-ink,#121826)]">Company <span className="font-normal text-[var(--lit-text-muted)]">(optional)</span></label>
                <input id="account-company" autoComplete="organization" maxLength={160} value={form.companyName} onChange={set("companyName")} placeholder="Company or organisation" className={inputClass} />
              </div>
              <div>
                <label htmlFor="account-phone" className="mb-1.5 block text-[13px] font-medium text-[var(--lit-ink,#121826)]">Phone <span className="font-normal text-[var(--lit-text-muted)]">(optional)</span></label>
                <input id="account-phone" type="tel" autoComplete="tel" maxLength={20} value={form.phoneNumber} onChange={set("phoneNumber")} placeholder="+91 98765 43210" className={inputClass} />
              </div>
            </div>
          </div>
        </Panel>
      </form>

      <Panel title="Account">
        <Row label="Email" hint="Used to sign in. Contact support to change it.">
          <span className="inline-flex max-w-full flex-wrap items-center gap-2 text-[14px] text-[var(--lit-ink,#121826)]">
            <span className="min-w-0 break-all">{props.email}</span>
            {props.emailVerified ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11.5px] font-medium text-emerald-700">
                <BadgeCheck className="h-3.5 w-3.5" /> Verified
              </span>
            ) : null}
          </span>
        </Row>
        {props.memberSince ? (
          <Row label="Member since">
            <span className="text-[14px] text-[var(--lit-ink,#121826)]">{props.memberSince}</span>
          </Row>
        ) : null}
        <Row label="Linked sign-in methods" hint="Supported authentication options for Logic Intelligence Technologies.">
          <div className="flex flex-wrap gap-1.5">
            {(["google", "github", "email_otp"] as const).map((p) => {
              const label = p === "google" ? "Google" : p === "github" ? "GitHub" : "Email OTP";
              const connected =
                (props.linkedProviders ?? []).includes(p) ||
                (p === "email_otp" && (props.linkedProviders?.includes("email") || props.emailVerified));
              return (
                <span
                  key={p}
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium ${
                    connected
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-[var(--lit-border-light,#DFE7EF)] bg-[var(--lit-cloud,#F7F9FC)] text-[var(--lit-text-muted,#52677C)]"
                  }`}
                >
                  {label}{connected ? " · Connected" : ""}
                </span>
              );
            })}
          </div>
        </Row>
        <SignOutEverywhere />
        <Row label="Your privacy & DPDP data" hint="Export a complete JSON archive or manage chat retention.">
          <Link href="/settings/privacy-hub" replace scroll={false} className={ghostButtonClass}>
            Privacy Help Hub →
          </Link>
        </Row>
        <Row label="Delete account" hint="Ask us to permanently delete your account and data. We confirm by email and finish within 30 days.">
          <Link href="/settings/privacy#delete-account" replace scroll={false} className="inline-flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-[13.5px] font-semibold text-red-600 transition-colors hover:bg-red-50">
            Delete account
          </Link>
        </Row>
      </Panel>

      <Panel title="Account ID" description="Share this with our team if they ask which account you mean.">
        <div className="px-5 py-4 sm:px-6">
          <CopyField value={props.userId} label="account ID" />
        </div>
      </Panel>
    </div>
  );
}

/** Round photo with a camera overlay. Click to upload; the small bin removes a custom photo. */
function ProfilePhoto({ customUrl, providerUrl, name, onError }: { customUrl: string | null; providerUrl: string | null; name: string; onError: (message: string | null) => void }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [url, setUrl] = useState(customUrl);
  const [busy, setBusy] = useState(false);
  const setError = onError;
  const shown = url || providerUrl;
  const letter = (name.trim().charAt(0) || "U").toUpperCase();

  async function upload(file: File) {
    setError(null);
    if (!PHOTO_TYPES.includes(file.type)) return setError("Use a JPG, PNG or WebP image.");
    if (file.size > MAX_PHOTO_BYTES) return setError("The photo must be smaller than 2 MB.");
    setBusy(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/profile/avatar", { method: "POST", body });
      const json = (await res.json().catch(() => ({}))) as { avatarUrl?: string; error?: string };
      if (!res.ok || !json.avatarUrl) return setError(json.error || "Upload failed. Please try again.");
      setUrl(json.avatarUrl);
      reloadAccount();
      router.refresh();
    } catch {
      setError("Upload failed. Check your connection and try again.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  async function remove() {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch("/api/profile/avatar", { method: "DELETE" });
      if (!res.ok) return setError("Could not remove the photo. Please try again.");
      setUrl(null);
      reloadAccount();
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        aria-label={url ? "Change profile photo" : "Upload a profile photo"}
        className="group relative block h-[60px] w-[60px] overflow-hidden rounded-full bg-gradient-to-br from-[var(--lit-navy,#0B2545)] to-[var(--lit-blue,#1565C0)] ring-1 ring-[var(--lit-border-light,#DFE7EF)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lit-blue,#1565C0)]"
      >
        {shown ? (
          <Image src={shown} alt="" width={60} height={60} className="h-full w-full object-cover" />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-[22px] font-semibold text-white">{letter}</span>
        )}
        <span className={`absolute inset-0 flex items-center justify-center bg-black/45 text-white transition-opacity ${busy ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"}`}>
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Camera className="h-5 w-5" />}
        </span>
      </button>
      {url && !busy ? (
        <button
          type="button"
          onClick={() => void remove()}
          aria-label="Remove profile photo"
          className="absolute -bottom-1 -right-1 grid h-6 w-6 place-items-center rounded-full border border-[var(--lit-border-light,#DFE7EF)] bg-white text-slate-500 shadow-xs hover:text-red-600"
        >
          <Trash2 className="h-3 w-3" />
        </button>
      ) : null}
      <input
        ref={input}
        type="file"
        accept={PHOTO_TYPES.join(",")}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void upload(f);
        }}
      />
    </div>
  );
}

/** Ends every session for this account, then returns to the login page. */
function SignOutEverywhere() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setBusy(true);
    setError(null);
    const { error: err } = await getClientSupabase().auth.signOut({ scope: "global" });
    if (err) {
      setBusy(false);
      setError("Could not sign out everywhere. Please try again.");
      return;
    }
    window.location.assign("/login");
  }

  return (
    <Row label="Log out of all devices" hint={error ?? "Signs you out on every phone, tablet and computer, including this one."}>
      <button type="button" onClick={() => void signOut()} disabled={busy} className={ghostButtonClass}>
        {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LogOut className="h-4 w-4" />} Log out
      </button>
    </Row>
  );
}
