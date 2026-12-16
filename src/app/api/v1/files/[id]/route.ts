import { NextResponse } from "next/server";
import { authenticateDeveloperRequest, hasDeveloperScope } from "@/lib/mcp/auth";
import { db } from "@/lib/logic/server";
import { ATTACH } from "@/config/logic-attachments";
import { readFileBuffer } from "@/lib/logic/attachments";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

function err(status: number, type: string, message: string) {
  return NextResponse.json({ error: { type, message } }, { status, headers: { "Cache-Control": "no-store" } });
}

function safeId(raw: string): string | null {
  const clean = decodeURIComponent(raw).trim();
  if (!clean || clean.includes("..") || clean.includes("/") || !/^[a-zA-Z0-9._-]+$/.test(clean)) return null;
  return clean;
}

export async function GET(req: Request, { params }: Ctx) {
  const auth = await authenticateDeveloperRequest(req);
  if (!auth) return err(401, "authentication_error", "Unauthorized");
  if (!hasDeveloperScope(auth, "files")) return err(403, "permission_error", "Requires `files` scope");

  const fileId = safeId((await params).id);
  if (!fileId) return err(400, "invalid_request_error", "Invalid file id");

  const path = `${auth.userId}/api-files/${fileId}`;
  const { data, error } = await db.storage.from(ATTACH.bucket).download(path);
  if (error || !data) return err(404, "not_found_error", "File not found");

  const buf = Buffer.from(await data.arrayBuffer());
  const filename = fileId.replace(/^[a-f0-9-]+__/, "");
  const extracted = await readFileBuffer(filename, buf, 24_000).catch(() => null);

  return NextResponse.json(
    {
      id: fileId,
      object: "file",
      filename,
      bytes: buf.length,
      extracted_text: extracted?.text ?? null,
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function DELETE(req: Request, { params }: Ctx) {
  const auth = await authenticateDeveloperRequest(req);
  if (!auth) return err(401, "authentication_error", "Unauthorized");
  if (!hasDeveloperScope(auth, "files")) return err(403, "permission_error", "Requires `files` scope");

  const fileId = safeId((await params).id);
  if (!fileId) return err(400, "invalid_request_error", "Invalid file id");

  const path = `${auth.userId}/api-files/${fileId}`;
  const { error } = await db.storage.from(ATTACH.bucket).remove([path]);
  if (error) return err(500, "api_error", "Could not delete file");

  return NextResponse.json({ id: fileId, object: "file", deleted: true }, { headers: { "Cache-Control": "no-store" } });
}
