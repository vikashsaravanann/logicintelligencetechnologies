import type { ReactNode } from "react";

/**
 * One centred error card for 404, 500 and the global crash page.
 * Equal-width buttons in a single row (stacked on phones), Logic Intelligence
 * Technologies logo on top, light by default and dark when the system (or the
 * /logic workspace) is dark. Plain <a>/<button> only, so it also works inside
 * global-error where the app layout is gone.
 */

export type ErrorAction =
  | { kind: "link"; href: string; label: string; icon?: ReactNode; primary?: boolean }
  | { kind: "button"; onClick: () => void; label: string; icon?: ReactNode; primary?: boolean };

const CSS = `
.lit-err{min-height:100vh;min-height:100dvh;display:flex;align-items:center;justify-content:center;padding:24px 16px;background:#F7F9FC;color:#121826;font-family:inherit}
.lit-err-card{width:100%;max-width:560px;text-align:center;background:#fff;border:1px solid #E2E8F0;border-radius:28px;padding:40px 28px;box-shadow:0 20px 60px -30px rgba(15,23,42,.25)}
.lit-err-logo{width:56px;height:56px;border-radius:9999px;margin:0 auto 18px;display:block;box-shadow:0 0 0 4px #fff,0 6px 18px -6px rgba(15,23,42,.35)}
.lit-err-brand{font-size:11px;letter-spacing:.18em;text-transform:uppercase;font-weight:600;color:#64748B}
.lit-err-code{display:inline-flex;align-items:center;margin-top:14px;padding:4px 12px;border-radius:9999px;font-size:12px;font-weight:700;letter-spacing:.08em;background:#EEF2FF;color:#4338CA}
.lit-err-code[data-tone="danger"]{background:#FFF1F2;color:#BE123C}
.lit-err h1{margin:14px 0 8px;font-size:clamp(22px,4vw,28px);line-height:1.2;font-weight:700;letter-spacing:-.01em}
.lit-err p{margin:0 auto;max-width:420px;font-size:15px;line-height:1.6;color:#475569}
.lit-err-ref{margin:16px auto 0;max-width:420px;padding:8px 12px;border-radius:12px;background:#F1F5F9;border:1px solid #E2E8F0;font:12px ui-monospace,SFMono-Regular,Menlo,monospace;color:#334155;word-break:break-all}
.lit-err-actions{margin-top:28px;display:grid;gap:10px;grid-template-columns:1fr}
@media (min-width:480px){.lit-err-actions[data-n="2"]{grid-template-columns:repeat(2,1fr)}.lit-err-actions[data-n="3"]{grid-template-columns:repeat(3,1fr)}}
.lit-err-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:46px;padding:0 16px;border-radius:9999px;font-size:14px;font-weight:600;text-decoration:none;cursor:pointer;border:1px solid #E2E8F0;background:#fff;color:#121826;transition:background .15s,transform .15s;white-space:nowrap}
.lit-err-btn:hover{background:#F8FAFC;transform:translateY(-1px)}
.lit-err-btn[data-primary="true"]{background:#0B2545;border-color:#0B2545;color:#fff}
.lit-err-btn[data-primary="true"]:hover{background:#13315C}
.lit-err-btn:focus-visible{outline:2px solid #3B82F6;outline-offset:2px}
.lit-err-btn svg{width:16px;height:16px;flex:none}
.lit-err-foot{margin-top:22px;font-size:12px;color:#94A3B8}
.lit-err-foot a{color:inherit}
@media (prefers-color-scheme:dark){
.lit-err{background:#0A0B0E;color:#F8FAFC}
.lit-err-card{background:#14151A;border-color:rgba(255,255,255,.1);box-shadow:none}
.lit-err-logo{box-shadow:0 0 0 4px #14151A}
.lit-err p{color:#CBD5E1}.lit-err-brand,.lit-err-foot{color:#94A3B8}
.lit-err-code{background:rgba(99,102,241,.18);color:#C7D2FE}.lit-err-code[data-tone="danger"]{background:rgba(244,63,94,.16);color:#FDA4AF}
.lit-err-ref{background:#0F1014;border-color:rgba(255,255,255,.1);color:#CBD5E1}
.lit-err-btn{background:#1C1D23;border-color:rgba(255,255,255,.12);color:#F8FAFC}.lit-err-btn:hover{background:#24252C}
.lit-err-btn[data-primary="true"]{background:#F8FAFC;border-color:#F8FAFC;color:#0A0B0E}.lit-err-btn[data-primary="true"]:hover{background:#E2E8F0}
}
[data-logic-theme="light"] .lit-err{background:#F7F9FC;color:#121826}
[data-logic-theme="dark"] .lit-err{background:#0A0B0E;color:#F8FAFC}
[data-logic-theme="dark"] .lit-err-card{background:#14151A;border-color:rgba(255,255,255,.1)}
[data-logic-theme="dark"] .lit-err p{color:#CBD5E1}
[data-logic-theme="dark"] .lit-err-btn{background:#1C1D23;border-color:rgba(255,255,255,.12);color:#F8FAFC}
[data-logic-theme="dark"] .lit-err-btn[data-primary="true"]{background:#F8FAFC;color:#0A0B0E}
`;

export function ErrorShell({
  code,
  tone = "info",
  title,
  message,
  reference,
  actions,
}: {
  code: string;
  tone?: "info" | "danger";
  title: string;
  message: string;
  reference?: string | null;
  actions: ReadonlyArray<ErrorAction>;
}) {
  const shown = actions.slice(0, 3);
  return (
    <main id="main-content" className="lit-err">
      <style dangerouslySetInnerHTML={{ __html: CSS }} />
      <section className="lit-err-card" aria-labelledby="lit-err-title">
        {/* eslint-disable-next-line @next/next/no-img-element -- must render without the Next image loader in global-error */}
        <img className="lit-err-logo" src="/images/logos/circular/lit-company-256.png" alt="Logic Intelligence Technologies" width={56} height={56} />
        <div className="lit-err-brand">Logic&nbsp;Intelligence&nbsp;Technologies</div>
        <span className="lit-err-code" data-tone={tone}>{code}</span>
        <h1 id="lit-err-title">{title}</h1>
        <p>{message}</p>
        {reference ? <div className="lit-err-ref">Reference: {reference}</div> : null}
        <div className="lit-err-actions" data-n={shown.length}>
          {shown.map((a) =>
            a.kind === "link" ? (
              <a key={a.label} className="lit-err-btn" data-primary={a.primary ? "true" : "false"} href={a.href}>
                {a.icon}
                {a.label}
              </a>
            ) : (
              <button key={a.label} type="button" className="lit-err-btn" data-primary={a.primary ? "true" : "false"} onClick={a.onClick}>
                {a.icon}
                {a.label}
              </button>
            ),
          )}
        </div>
        <div className="lit-err-foot">
          Need help? <a href="mailto:support@logicintelligencetechnologies.in">support@logicintelligencetechnologies.in</a>
        </div>
      </section>
    </main>
  );
}
