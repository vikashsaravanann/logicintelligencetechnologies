import { NextResponse } from "next/server";
import { getVerifiedClientUser } from "@/lib/auth/client-auth";
import { resolveClientIdentity } from "@/lib/auth/client-identity";
import { createDownloadUrl } from "@/lib/documents/storage";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Opens a document that the company issued to this client. The link to the file works for one minute. */
export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const notFound = () => NextResponse.json({ error: "Document not found." }, { status: 404 });
  if (!UUID.test(id)) return notFound();
  const client = await getVerifiedClientUser();
  if (!client) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { clientId } = await resolveClientIdentity(client.user.id);
  if (!clientId) return notFound();

  const { data: doc } = await supabaseAdmin.from("client_documents").select("current_version_id").eq("id", id).eq("client_id", clientId).eq("status", "issued").maybeSingle();
  if (!doc?.current_version_id) return notFound();
  const { data: version } = await supabaseAdmin.from("client_document_versions").select("storage_path").eq("id", doc.current_version_id).eq("document_id", id).maybeSingle();
  if (!version) return notFound();
  try {
    return NextResponse.redirect(await createDownloadUrl(version.storage_path), { status: 302, headers: { "Cache-Control": "private, no-store" } });
  } catch (error) {
    console.error("[client-document]", error);
    return NextResponse.json({ error: "The file could not be opened. Please try again." }, { status: 503 });
  }
}
