import "server-only";
import { formatPaise } from "@/config/catalog";
import { readProjects } from "@/lib/admin/projects";
import { projectsNamed, reminderText, sinceText, stepLabel, turnText, type ProjectRow } from "@/lib/admin/projects-pure";
import { isFounderChat } from "@/lib/notify/founder-alerts";
import { openOrders, sendOrder } from "@/lib/orders/service";
import { siteUrl } from "@/lib/payments/checkout";
import { KINDS } from "@/lib/projects/answers";
import { adminProjectPath, isFinished } from "@/lib/projects/steps";
import type { FounderAct } from "@/lib/projects/founder-actions";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { must } from "@/lib/supabase/read";
import type { InboundMessage } from "./channels";
import { handoverRows, isPicture, kindOf, linkFrom, mergeRows, type Picture, type ProjectPlan } from "./founder-projects-pure";

/**
 * Projects in the founder's own chat. Nothing reaches a client before his yes, and deleting asks twice. Every function
 * checks once more that the message comes from his own number, so that no other way into this file can give orders.
 */
type Shown = { plan: ProjectPlan; ask: string };
const BY = "founder on WhatsApp", STRANGER = "This is only possible from the founder's own number.";
const adminUrl = (id: string) => `${siteUrl()}${adminProjectPath(id)}`;
const act = async (id: string, order: FounderAct): Promise<string> => {
  const { founderAct } = await import("@/lib/projects/founder-actions"), r = await founderAct(id, order, BY);
  return r.ok ? `✅ ${r.text}` : `**Not done.** ${r.text}\n${adminUrl(id)}`;
};
const lineOf = (p: ProjectRow, now: Date) => `- **${p.business}**, ${stepLabel(p.step)}. ${p.turn === "mine" ? "**Your turn**" : p.turn === "client" ? "The client's turn" : turnText(p)} ${p.turn === "mine" || p.turn === "client" ? sinceText(p.since, now) : ""}`.trim();

async function named(name: string): Promise<ProjectRow | string> {
  const rows = await readProjects(), hit = rows.find((r) => r.id === name) ?? null;
  if (hit) return hit;
  const found = projectsNamed(rows, name);
  if (found.length === 1) return found[0];
  return found.length ? `**Which project?**\n${found.slice(0, 8).map((r) => `- ${r.ref}: ${r.business}, ${r.title}`).join("\n")}\n\nPlease say it again with the number of the project.` : `**There is no project for "${name}".** Write PROJECTS to see all of them.`;
}
/** Is there a project of this name? "Write to Ravi" can also mean a person from the leads. */
export async function hasProject(name: string): Promise<boolean> {
  return projectsNamed(await readProjects(), name).length > 0;
}

/** The pictures that he has just sent, and the message before this one. */
async function before(msg: InboundMessage, now = new Date()): Promise<{ pictures: Picture[]; text: string | null }> {
  const [chat, rows] = await Promise.all([
    must(supabaseAdmin.from("channel_chats").select("pending").eq("channel", msg.channel).eq("chat_id", msg.chatId).maybeSingle()),
    must(supabaseAdmin.from("channel_messages").select("body, external_id, created_at").eq("channel", msg.channel).eq("chat_id", msg.chatId).eq("direction", "in").gte("created_at", new Date(now.getTime() - 15 * 60_000).toISOString()).order("created_at", { ascending: false }).limit(3)),
  ]);
  const kept = chat?.pending as { flow?: string; pictures?: Picture[]; at?: string } | null, fresh = kept?.flow === "pictures" && now.getTime() - Date.parse(kept.at ?? "") < 15 * 60_000 ? kept.pictures ?? [] : [];
  const all = [...fresh, ...(isPicture(msg.media) && !fresh.some((f) => f.id === msg.media?.id && f.url === msg.media?.url) ? [msg.media] : [])];
  return { pictures: all, text: ((rows ?? []) as { body: string; external_id: string | null }[]).find((r) => r.external_id !== msg.externalId)?.body ?? null };
}
/** A picture without an order waits a few minutes for the sentence that belongs to it. An open question is never lost. */
export async function keepPicture(msg: InboundMessage, pending: unknown, now = new Date()): Promise<void> {
  const p = pending as { flow?: string; at?: string; pictures?: Picture[] } | null | undefined, age = now.getTime() - Date.parse(p?.at ?? "");
  if (!isPicture(msg.media) || (p?.flow && p.flow !== "pictures" && age < 60 * 60_000)) return;
  const old = p?.flow === "pictures" && age < 15 * 60_000 ? p.pictures ?? [] : [];
  await must(supabaseAdmin.from("channel_chats").update({ pending: { flow: "pictures", pictures: [...old, msg.media].slice(-10), at: now.toISOString() } }).eq("channel", msg.channel).eq("chat_id", msg.chatId));
}

async function heldQuotation(projectId: string) {
  const ids = (((await must(supabaseAdmin.from("quotations").select("id").eq("engagement_id", projectId).limit(50))) ?? []) as { id: string }[]).map((q) => q.id);
  return ids.length ? (await openOrders(["ask", "held", "stopped"])).find((o) => o.quotation_id && ids.includes(o.quotation_id)) ?? null : null;
}

/** What will happen, in words, before the yes. A plain text means: this is not possible, and why. */
export async function previewProject(p: ProjectPlan, msg: InboundMessage): Promise<Shown | string> {
  if (!isFounderChat(msg, process.env)) return STRANGER;
  if (p.action === "project_list" || p.action === "project_open") return executeProject(p, msg);
  if (p.action === "project_new") {
    const lead = p.email && p.phone ? null : ((await must(supabaseAdmin.from("outreach_leads").select("name, email, phone, whatsapp").ilike("name", (p.company || p.name).replace(/[%_]/g, "")).limit(2))) ?? []) as { email: string | null; phone: string | null; whatsapp: string | null }[] | null;
    const known = lead?.length === 1 ? lead[0] : null, typed = p.email && msg.text.toLowerCase().includes(p.email.toLowerCase()) ? p.email : null, email = typed ?? known?.email ?? null, kind = kindOf(p.project);
    if (!email) return `**Please send me the email address of ${p.name}.** The client signs in with it. For example:\nNew project for ${p.name}: ${p.project}, name@example.com`;
    return { plan: { ...p, email, phone: p.phone ?? known?.whatsapp ?? known?.phone ?? null }, ask: `**New project for ${p.company || p.name}**\n- ${KINDS[kind]}${p.wish ? `\n- First wishes: ${p.wish}` : ""}\n- ${email} gets one email with the link to step 1` };
  }
  const row = await named(p.name);
  if (typeof row === "string") return row;
  const plan = { ...p, name: row.id } as ProjectPlan, title = `${row.business}, ${row.title}`, over = isFinished(row.state);
  switch (p.action) {
    case "project_approve": {
      if (row.turn !== "mine" || (p.step && row.step.slug !== p.step)) return `**Nothing to confirm.** ${title}\n${stepLabel(row.step)}. ${turnText(row)}.`;
      if (row.step.key === "checklist") {
        const o = await heldQuotation(row.id);
        return o ? { plan, ask: `**Shall I send the quotation to ${row.name}?**\n- ${title}\n- ${formatPaise(o.total_paise)}` } : `**The price is missing.** Please make the quotation for ${row.business}. As soon as you publish it, step 2 opens.\n${siteUrl()}/admin/quotations/new?project=${row.id}`;
      }
      if (row.step.key !== "sow" && row.step.key !== "onboarding") return `**This step needs something else.** ${turnText(row)}.\n${adminUrl(row.id)}`;
      return { plan: { ...plan, step: row.step.key === "sow" ? "agreement" : "onboarding" } as ProjectPlan, ask: `**Shall I confirm “${row.step.title}”?**\n- ${title}\n- The next step opens, and the client is told` };
    }
    case "project_ask": return { plan, ask: `**Shall I ask ${row.name} for this?**\n${title}, ${row.step.title}\n\n${p.text}` };
    case "project_message": return { plan, ask: `**Shall I write this to ${row.name}?**\n${title}\n\n${p.text}` };
    case "project_remind": {
      if (row.turn !== "client") return `**There is nothing to remind.** ${title}\n${turnText(row)}.`;
      const text = reminderText(row.name, row.title, row.step);
      return { plan: { action: "project_message", name: row.id, text }, ask: `**Shall I send this reminder to ${row.name}?**\n\n${text}` };
    }
    case "project_progress": {
      if (row.step.number < 6 || over) return `**The development is not open.** ${title}\n${stepLabel(row.step)}. ${turnText(row)}.`;
      const earlier = await before(msg), link = linkFrom(msg.text, earlier.text), pictures = earlier.pictures;
      if (p.percent == null && !p.note && !p.done?.length && !p.next?.length && !link && !pictures.length) return "**What is new?** For example: Ravi 60 percent: header and shop are done, payment comes next.";
      return { plan: { ...plan, link, pictures } as ProjectPlan, ask: [`**News for ${row.name}**, ${row.title}`, p.percent != null ? `- ${p.percent} percent` : "", p.done?.length ? `- Done: ${p.done.join(", ")}` : "", p.next?.length ? `- Next: ${p.next.join(", ")}` : "", link ? `- Link: ${link}` : "", pictures.length ? `- ${pictures.length} ${pictures.length === 1 ? "picture" : "pictures"}` : "", p.note ? `\n${p.note}` : "", "\nShall I save it and tell the client?"].filter(Boolean).join("\n") };
    }
    case "project_ready": {
      if (row.step.key !== "development") return `**The work is not at this step.** ${title}\n${stepLabel(row.step)}. ${turnText(row)}.`;
      const link = linkFrom(msg.text, (await before(msg)).text);
      return { plan: { ...plan, link } as ProjectPlan, ask: `**Is it ready for ${row.name}?**\n- ${title}\n- ${link ?? "Without a link"}${p.note ? `\n- ${p.note}` : ""}\n- The client checks the result and accepts it` };
    }
    case "project_handover": return { plan, ask: `**Handover for ${row.name}**\n${title}\n${handoverRows(p.items).map((r) => `- ${r.title}${r.details ? `: ${r.details}` : ""}`).join("\n")}${p.note ? `\n\n${p.note}` : ""}\n\nShall I save this list? The client sees it at the last step.` };
    case "project_finish": return row.step.key !== "handover" || over ? `**${over ? "It is finished already." : "It is not at the last step yet."}** ${title}\n${over ? "" : `${stepLabel(row.step)}. ${turnText(row)}.`}`.trim() : { plan, ask: `**Shall I finish this project?**\n- ${title}\n- The client is told that everything is done` };
    case "project_price": {
      if (row.step.number > 3 || (row.step.key === "sow" && row.state === "waiting")) return `**The agreement is signed, so the price stays.** ${title}`;
      return { plan, ask: `**New price for ${row.name}**\n- ${title}\n- ${row.paise ? `${formatPaise(row.paise)} until now, ` : ""}${formatPaise(Math.round(p.amount_rupees * 100))} from now on\n- Reason: ${p.reason}\n- The client gets the new quotation and accepts it again` };
    }
    case "project_delete": {
      const { binCheck } = await import("@/lib/admin/bin"), check = await binCheck("project", row.id);
      if (check.keep) return `**This project cannot be deleted.** Something in it is paid or signed and must be kept by law. You can cancel it here:\n${adminUrl(row.id)}`;
      return { plan, ask: `**Delete this project?** (question 1 of 2)\n- ${title}\n- ${stepLabel(row.step)}` };
    }
  }
}

async function overview(row: ProjectRow): Promise<string> {
  const { projectForFounder } = await import("@/lib/projects/view"), v = await projectForFounder(row.id), now = new Date();
  if (!v) return "This project is not there any more.";
  const pay = (word: string, x: typeof v.payments.first) => (x ? `- ${word}: ${formatPaise(x.paise)}, ${x.paidAt ? "paid" : "not paid yet"}` : ""), open = v.corrections.filter((c) => c.state === "sent");
  return [
    `**${row.business}**, ${row.title}`, `${row.ref}`,
    `- ${stepLabel(row.step)}`, `- ${turnText(row)}${row.turn === "mine" || row.turn === "client" ? `, ${sinceText(row.since, now)}` : ""}`,
    `- ${row.name}, ${row.phone ? `${row.phone}, ` : ""}${row.email}`,
    v.requirements ? `- Wants: ${v.requirements.what.slice(0, 240)}` : v.wish.what ? `- First wishes: ${v.wish.what.slice(0, 240)}` : "",
    v.quotation ? `- Price: ${formatPaise(v.quotation.totalPaise)}, ${v.quotation.accepted ? "accepted" : "not accepted yet"}` : "- Price: no quotation yet",
    pay("First half", v.payments.first), pay("Second half", v.payments.second),
    row.step.number >= 6 ? `- Progress: ${v.progress.percent} percent${v.progress.note ? `. ${v.progress.note.slice(0, 200)}` : ""}` : "",
    ...open.slice(0, 3).map((c) => `- Wants a correction: ${c.right.slice(0, 160)}`),
    v.tickets.length ? `- Tickets: ${v.tickets.slice(0, 3).map((t) => `${t.ref} (${t.status})`).join(", ")}` : "",
    adminUrl(row.id),
  ].filter(Boolean).join("\n");
}

/** Does it. Looking comes here directly, everything else after his yes. `again` asks one more question. */
export async function executeProject(p: ProjectPlan, msg: InboundMessage, again?: (plan: ProjectPlan, text: string) => Promise<string>): Promise<string> {
  if (!isFounderChat(msg, process.env)) return STRANGER;
  if (p.action === "project_list") {
    const rows = (await readProjects()).filter((r) => r.turn === "mine" || r.turn === "client"), now = new Date(), mine = rows.filter((r) => r.turn === "mine").length;
    return rows.length ? `**${rows.length} running ${rows.length === 1 ? "project" : "projects"}, ${mine} ${mine === 1 ? "waits" : "wait"} for you**\n${rows.slice(0, 20).map((r) => lineOf(r, now)).join("\n")}\n\nWrite OPEN PROJECT and the name to see more.\n${siteUrl()}/admin/projects` : `**No project is running.**\nWrite for example: New project for Ravi Stores: online shop, ravi@example.com`;
  }
  if (p.action === "project_new") {
    const { openProject } = await import("@/lib/projects/open"), kind = kindOf(p.project);
    const r = await openProject({ name: p.name, business: p.company || null, email: p.email!, phone: p.phone, kind, source: "founder", ...(p.wish ? { wish: { kind, what: p.wish } } : {}) });
    if (!r.ok) return `**The project was not opened.** ${r.error}`;
    return `${r.already ? `**${p.name} has an open project of this kind already.** Nothing was sent.` : `✅ **The project ${r.ref} is open.** ${p.email} gets the link by email.`}\n${adminUrl(r.id)}`;
  }
  const row = await named(p.name);
  if (typeof row === "string") return row;
  switch (p.action) {
    case "project_open": return overview(row);
    case "project_approve": {
      if (row.step.key !== "checklist") return act(row.id, { do: "approve", step: p.step === "onboarding" ? "onboarding" : "sow" });
      const o = await heldQuotation(row.id), sent = o ? await sendOrder(o.id, "founder") : "nothing";
      return sent === "sent" ? `✅ **${row.name} has the quotation now.** ${formatPaise(o!.total_paise)}` : sent === "failed" ? `**The quotation could not be sent.** Please look here:\n${adminUrl(row.id)}` : "This quotation is out already.";
    }
    case "project_ask": {
      // Only three steps can go back to the client. For the others the same words go to him as a message.
      const ask = row.step.key === "checklist" || row.step.key === "sow" || row.step.key === "onboarding";
      return act(row.id, ask ? { do: "askChange", text: p.text, step: row.step.key } : { do: "message", text: p.text });
    }
    case "project_message": return act(row.id, { do: "message", text: p.text });
    case "project_progress": return saveProgress(row, p);
    case "project_ready": return act(row.id, { do: "ready", ...(p.link ? { link: p.link } : {}), ...(p.note ? { note: p.note } : {}) });
    case "project_handover": return act(row.id, { do: "handover", rows: handoverRows(p.items), note: p.note ?? "" });
    case "project_finish": return act(row.id, { do: "finish" });
    case "project_price": return act(row.id, { do: "changePrice", paise: Math.round(p.amount_rupees * 100), reason: p.reason });
    case "project_delete": {
      if (!p.sure) return again ? again({ ...p, name: row.id, sure: true }, `**Really delete ${row.business}, ${row.title}?** (question 2 of 2)\nIt lies in the bin for 30 days. You can take it back in Admin → Bin.`) : "Please write it once more.";
      const { BinRefused, binDelete } = await import("@/lib/admin/bin");
      try {
        await binDelete("project", row.id, BY, false);
        return `🗑️ **${row.business} is in the bin.** You can take it back for 30 days:\n${siteUrl()}/admin/bin`;
      } catch (error) {
        if (error instanceof BinRefused) return `**Not deleted.** ${error.message}`;
        throw error;
      }
    }
    default: return "There is nothing to do.";
  }
}

async function saveProgress(row: ProjectRow, p: Extract<ProjectPlan, { action: "project_progress" }>): Promise<string> {
  const [{ projectForFounder }, { saveProjectFile }, { fetchMedia }] = await Promise.all([import("@/lib/projects/view"), import("@/lib/projects/files"), import("./media")]);
  const v = await projectForFounder(row.id);
  if (!v) return "This project is not there any more.";
  const names: string[] = [];
  let lost = 0;
  for (const m of p.pictures ?? []) {
    const file = await fetchMedia(m), saved = file ? await saveProjectFile(row.id, file.buf, file.mime) : null;
    if (saved?.ok) names.push(saved.name); else lost++;
  }
  const old = v.progress.pictures.map((path) => decodeURIComponent(path.split("/").at(-1)!)), rows = p.done?.length || p.next?.length ? mergeRows(v.progress.rows, p.done ?? [], p.next ?? []) : undefined;
  const said = await act(row.id, { do: "progress", ...(p.percent != null ? { percent: p.percent } : {}), ...(p.note ? { note: p.note } : {}), ...(p.link ? { link: p.link } : {}), ...(rows ? { rows } : {}), ...(names.length ? { pictures: [...new Set([...old, ...names])].slice(-20) } : {}) });
  return `${said}${lost ? `\n**${lost} ${lost === 1 ? "picture" : "pictures"} could not be saved.** Please add ${lost === 1 ? "it" : "them"} in Admin:\n${adminUrl(row.id)}` : ""}`;
}
