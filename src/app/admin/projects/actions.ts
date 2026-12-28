"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { recordAdminAction } from "@/lib/admin/audit";
import { changeProjectContact, contactSchema, type ProjectContact } from "@/lib/admin/project-contact";
import { requireCapabilityAction } from "@/lib/auth/session";
import { recordFailure } from "@/lib/ops/failure";
import { KINDS, type ProjectKind } from "@/lib/projects/answers";
import { answerCorrection, founderAct, founderActSchema, type FounderAct, type FounderAnswer } from "@/lib/projects/founder-actions";
import { openProject } from "@/lib/projects/open";

const refSchema = z.string().trim().min(3).max(80);
const FAILED = "This did not work. Please try again in a minute.";

/** One order from the project page. Only the Super Admin gets past the first line. */
export async function actOnProject(ref: string, act: FounderAct): Promise<FounderAnswer> {
  const session = await requireCapabilityAction(act?.do === "changePrice" ? "engagement.pricing.manage" : "engagement.stage.approve", `project.${String(act?.do).slice(0, 30)}`);
  const id = refSchema.safeParse(ref), order = founderActSchema.safeParse(act);
  if (!id.success || !order.success) return { ok: false, text: order.error?.issues[0]?.message ?? "This project is not known." };
  let answer: FounderAnswer;
  try {
    answer = await founderAct(id.data, order.data, session.email ?? session.userId);
  } catch (error) {
    await recordFailure(`project: ${order.data.do}`, error);
    answer = { ok: false, text: FAILED };
  }
  await recordAdminAction({ actor: { userId: session.userId, email: session.email, role: session.role }, action: `project.${order.data.do}`, capability: "engagement.stage.approve", target: { type: "client_engagement", id: id.data }, outcome: answer.ok ? "succeeded" : "failed" });
  revalidatePath("/admin/projects", "layout");
  return answer;
}

/** The answer to a request for a correction: done or declined, with a few words for the client. */
export async function answerProjectCorrection(id: string, state: "done" | "declined", answer: string): Promise<FounderAnswer> {
  const session = await requireCapabilityAction("engagement.stage.approve", "project.correction");
  const input = z.object({ id: z.string().min(3).max(80), state: z.enum(["done", "declined"]), answer: z.string().trim().min(2, "Please write a short answer.").max(2000) }).safeParse({ id, state, answer });
  if (!input.success) return { ok: false, text: input.error.issues[0]?.message ?? FAILED };
  let result: FounderAnswer;
  try {
    result = await answerCorrection(input.data.id, input.data.state, input.data.answer, session.email ?? session.userId);
  } catch (error) {
    await recordFailure("project: correction", error);
    result = { ok: false, text: FAILED };
  }
  await recordAdminAction({ actor: { userId: session.userId, email: session.email, role: session.role }, action: "project.correction", capability: "engagement.stage.approve", target: { type: "correction", id: input.data.id }, outcome: result.ok ? "succeeded" : "failed" });
  revalidatePath("/admin/projects", "layout");
  return result;
}

/** A corrected name, business, phone or email address. The address decides who can open the project. */
export async function saveProjectContact(id: string, raw: ProjectContact): Promise<FounderAnswer> {
  const session = await requireCapabilityAction("engagement.identity_change.approve", "project.contact");
  const project = z.string().uuid().safeParse(id), contact = contactSchema.safeParse(raw);
  if (!project.success || !contact.success) return { ok: false, text: contact.error?.issues[0]?.message ?? "This project is not known." };
  let result: FounderAnswer;
  try {
    result = await changeProjectContact(project.data, contact.data);
  } catch (error) {
    await recordFailure("project: contact", error);
    result = { ok: false, text: FAILED };
  }
  await recordAdminAction({ actor: { userId: session.userId, email: session.email, role: session.role }, action: "project.contact", capability: "engagement.identity_change.approve", target: { type: "client_engagement", id: project.data }, outcome: result.ok ? "succeeded" : "failed" });
  revalidatePath("/admin/projects", "layout");
  return result;
}

const newProject = z.object({
  name: z.string().trim().min(2, "Please write the name.").max(120),
  business: z.string().trim().max(160),
  email: z.string().trim().toLowerCase().email("Please write a correct email address.").max(254),
  phone: z.string().trim().max(30).refine((v) => v === "" || v.replace(/\D/g, "").length >= 8, "Please check the phone number."),
  kind: z.enum(Object.keys(KINDS) as [ProjectKind, ...ProjectKind[]]),
  wish: z.string().trim().max(4000),
});
export type NewProjectInput = z.input<typeof newProject>;
export type NewProjectAnswer = { ok: true; id: string; already: boolean } | { ok: false; error: string };

/** Opens a project at step 1. The client gets one welcome email with the link. */
export async function createProject(raw: NewProjectInput): Promise<NewProjectAnswer> {
  const session = await requireCapabilityAction("clients.write", "project.open");
  const input = newProject.safeParse(raw);
  if (!input.success) return { ok: false, error: input.error.issues[0]?.message ?? "Please check the form." };
  const { name, business, email, phone, kind, wish } = input.data;
  try {
    const r = await openProject({ name, business: business || null, email, phone: phone || null, kind, source: "admin", ...(wish ? { wish: { kind, what: wish } } : {}) });
    await recordAdminAction({ actor: { userId: session.userId, email: session.email, role: session.role }, action: "project.open", capability: "clients.write", target: { type: "client_engagement", id: r.ok ? r.id : "new" }, outcome: r.ok ? "succeeded" : "failed" });
    if (!r.ok) return r;
    revalidatePath("/admin/projects", "layout");
    return { ok: true, id: r.id, already: r.already };
  } catch (error) {
    await recordFailure("project: open", error);
    return { ok: false, error: FAILED };
  }
}
