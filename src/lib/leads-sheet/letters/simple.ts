import { COMPANY } from "@/config/company";
import { Ctx, esc, gap, page } from "./kit";

const F = "'Segoe UI',Helvetica,Arial,sans-serif";
/** A letter without any design: it looks like a mail from one person to another. */
export function simple(ctx: Ctx): string {
  const p = `font-family:${F};font-size:15px;line-height:1.6;color:#1f2933`;
  return page(ctx, "simple", ctx.raw("message").split(/\n\s*\n/)[1] ?? "", "#FFFFFF", `<table role="presentation" cellpadding="0" cellspacing="0" border="0" width="100%"><tr><td style="padding:22px 18px"><div style="max-width:600px">${ctx.text("message", "Your message", ctx.b.message, p)}${ctx.shot(14)}${gap(20)}<p style="margin:0;${p}">${ctx.line("bye", "Greeting at the end", "Kind regards,")}<br><strong>${esc(COMPANY.founder.name)}</strong></p>${gap(14)}<div style="border-top:1px solid #D9E2EC;padding-top:14px">${ctx.foot({ font: F, color: "#52606D", link: "#1565C0", align: "left" })}</div></div></td></tr></table>`);
}
