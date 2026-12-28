import "server-only";
import type { User } from "@supabase/supabase-js";
import { resolveClientIdentity } from "@/lib/auth/client-identity";
import { getEngagementStages } from "@/lib/engagements/db";
import { documentRef, releasedProposal } from "@/lib/engagements/project-record";
import { countCompletedSteps, withoutSettledScoping, type ClientEngagement } from "@/lib/engagements/types";
import { STEPS, projectPath, stateOf, todayOf } from "@/lib/projects/steps";
import { exactIlike } from "@/lib/supabase/exact-ilike";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { DatabaseError } from "@/lib/supabase/read";

export interface ClientDocument {
  id: string;
  name: string;
  reference: string;
  kind: "Agreement" | "Invoice" | "Receipt" | "Quotation" | "Document";
  date: string;
  status: string;
  /** Opens the PDF. Every one of these addresses checks the person again. */
  href: string;
}

const verifiedEmail = (user: User) => (user.email && user.email_confirmed_at && !user.is_anonymous ? user.email.trim().toLowerCase() : "");

/**
 * Every document of the signed-in client: agreements sent to their verified email, invoices and receipts,
 * the quotation and the agreement of each project, and files issued in the admin area.
 */
export async function listClientDocuments(user: User): Promise<{ documents: ClientDocument[]; incomplete: boolean }> {
  const email = verifiedEmail(user);
  if (!email) return { documents: [], incomplete: false };
  const identity = await resolveClientIdentity(user.id);
  const owners = [user.id, identity.clientId].filter((id): id is string => Boolean(id));
  // The company's own accounts can open every project; here they see only what was sent to them.
  const projectIds = identity.role === "client" ? identity.engagementIds : [];

  const [agreements, finance, files, projects] = await Promise.all([
    supabaseAdmin.from("digital_agreements").select("id, title, reference_code, status, secure_token, created_at, signed_at_utc").ilike("recipient_email", exactIlike(email)).in("status", ["sent", "viewed", "signed"]).limit(200),
    supabaseAdmin.from("financial_documents").select("id, title, doc_type, document_number, issued_at, created_at").eq("status", "issued").in("client_id", owners).limit(200),
    identity.clientId
      ? supabaseAdmin.from("client_documents").select("id, title, reference, updated_at").eq("status", "issued").eq("client_id", identity.clientId).not("current_version_id", "is", null).limit(200)
      : Promise.resolve({ data: [], error: null }),
    projectIds.length ? supabaseAdmin.from("client_engagements").select("*").in("id", projectIds).limit(50) : Promise.resolve({ data: [], error: null }),
  ]);
  const errors = [agreements.error, finance.error, files.error, projects.error].filter(Boolean);
  errors.forEach((error) => console.error("[client-documents]", error?.message));

  const list: ClientDocument[] = [];
  for (const a of agreements.data ?? []) {
    list.push({ id: a.id, name: a.title, reference: a.reference_code, kind: "Agreement", date: a.signed_at_utc ?? a.created_at, status: a.status === "signed" ? "Signed" : "Waiting for your signature", href: a.status === "signed" ? `/api/agreements/${a.secure_token}/pdf` : `/agreement/${a.secure_token}` });
  }
  for (const f of finance.data ?? []) {
    const receipt = /receipt/i.test(`${f.doc_type} ${f.title}`);
    list.push({ id: f.id, name: f.title, reference: f.document_number, kind: receipt ? "Receipt" : "Invoice", date: f.issued_at ?? f.created_at, status: "Issued", href: `/api/documents/financial/${f.id}` });
  }
  for (const d of files.data ?? []) {
    list.push({ id: d.id, name: d.title, reference: d.reference ?? "", kind: "Document", date: d.updated_at, status: "Issued", href: `/api/client/documents/${d.id}` });
  }
  for (const project of (projects.data ?? []) as ClientEngagement[]) {
    const proposal = releasedProposal(project);
    if (!proposal) continue;
    const at = proposal.issuedOn ?? project.updated_at;
    const path = `/api/engagements/${encodeURIComponent(project.engagement_ref)}/documents`;
    list.push({ id: `${project.id}-proposal`, name: project.project_title, reference: proposal.reference || documentRef("PROP", project.engagement_ref), kind: "Quotation", date: at, status: "Issued", href: `${path}/proposal` });
    const sow = (await getEngagementStages(project.id)).find((s) => s.stage_key === "sow");
    if (sow && sow.status !== "locked") {
      const signedAt = (sow.snapshot as { signedAt?: string } | null)?.signedAt;
      list.push({ id: `${project.id}-sow`, name: project.project_title, reference: documentRef("AGR", project.engagement_ref), kind: "Agreement", date: signedAt ?? sow.updated_at, status: signedAt ? "Signed" : "Waiting for your signature", href: `${path}/sow` });
    }
  }
  return { documents: list.sort((a, b) => String(b.date).localeCompare(String(a.date))), incomplete: errors.length > 0 };
}

/** Invoices of this account, or sent to its verified email. */
export async function listClientInvoices(user: User, limit = 200): Promise<Record<string, any>[]> {
  const email = verifiedEmail(user);
  const [own, sent] = await Promise.all([
    supabaseAdmin.from("invoices").select("*").eq("user_id", user.id).neq("status", "Draft").limit(limit),
    email ? supabaseAdmin.from("invoices").select("*").ilike("client_email", exactIlike(email)).neq("status", "Draft").limit(limit) : Promise.resolve({ data: [], error: null }),
  ]);
  for (const { error } of [own, sent]) if (error) throw new DatabaseError(error.message);
  const byId = new Map([...(own.data ?? []), ...(sent.data ?? [])].map((row) => [row.id as string, row as Record<string, any>]));
  return [...byId.values()].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, limit);
}

/** Tickets of this account, or opened with its verified email before signing in. */
export async function listClientTickets(user: User, limit = 100): Promise<Record<string, any>[]> {
  const email = verifiedEmail(user);
  const [own, sent] = await Promise.all([
    supabaseAdmin.from("support_tickets").select("*").eq("user_id", user.id).limit(limit),
    email ? supabaseAdmin.from("support_tickets").select("*").ilike("requester_email", exactIlike(email)).limit(limit) : Promise.resolve({ data: [], error: null }),
  ]);
  for (const { error } of [own, sent]) if (error) throw new DatabaseError(error.message);
  const byId = new Map([...(own.data ?? []), ...(sent.data ?? [])].map((row) => [row.id as string, row as Record<string, any>]));
  return [...byId.values()].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at))).slice(0, limit);
}

export interface ClientProject {
  id: string;
  reference: string;
  title: string;
  company: string;
  status: ClientEngagement["status"];
  stepsDone: number;
  stepCount: number;
  currentStep: string;
  updatedAt: string;
  /** The page with all steps of this project. */
  href: string;
}

/** The projects of the signed-in person, newest first: made for their address or for their company. The company's own accounts see only projects made for their address. */
export async function listClientEngagements(user: User): Promise<ClientEngagement[]> {
  const email = verifiedEmail(user);
  if (!email) return [];
  const identity = await resolveClientIdentity(user.id);
  if (identity.role === "client" && !identity.engagementIds.length) return [];
  const base = supabaseAdmin.from("client_engagements").select("*").order("created_at", { ascending: false }).limit(50);
  const { data, error } = identity.role === "client" ? await base.in("id", identity.engagementIds) : await base.ilike("contact_email", exactIlike(email));
  if (error) throw new DatabaseError(error.message);
  return (data ?? []) as ClientEngagement[];
}

/** The same projects with the step each one is on. */
export async function listClientProjects(user: User, known?: ClientEngagement[]): Promise<ClientProject[]> {
  const projects = known ?? (await listClientEngagements(user));
  if (!projects.length) return [];
  const { data: stages, error: stageError } = await supabaseAdmin.from("engagement_stages").select("engagement_id, stage_key, status").in("engagement_id", projects.map((e) => e.id));
  if (stageError) throw new DatabaseError(stageError.message);
  return projects.map((e) => {
    const own = withoutSettledScoping(((stages ?? []) as { engagement_id: string; stage_key: string; status: string }[]).filter((s) => s.engagement_id === e.id));
    const today = todayOf(STEPS.map((s) => ({ title: s.title, state: stateOf(own.find((x) => x.stage_key === s.key)?.status ?? "locked", s.key) })));
    return { id: e.id, reference: e.engagement_ref, title: e.project_title || "Project", company: e.company_name, status: e.status, stepsDone: countCompletedSteps(own), stepCount: STEPS.length, currentStep: today.title, updatedAt: e.updated_at, href: projectPath(e.engagement_ref) };
  });
}
