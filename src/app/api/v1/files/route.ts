import { NextResponse } from "next/server";
import { authenticateDeveloperRequest, hasDeveloperScope } from "@/lib/mcp/auth";
import { db } from "@/lib/logic/server";
import { ATTACH, attachmentType, checkAttachment, extOf } from "@/config/logic-attachments";
import { verifyMagicBytes } from "@/lib/storage/magic-bytes";
import { readFileBuffer } from "@/lib/logic/attachments";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function err(status: number, type: string, message: string) {
  return NextResponse.json({ error: { type, message } }, { status, headers: { "Cache-Control": "no-store" } });
}

export async function GET(req: Request) {
  const auth = await authenticateDeveloperRequest(req);
  if (!auth) return err(401, "authentication_error", "Unauthorized");
  if (!hasDeveloperScope(auth, "files")) return err(403, "permission_error", "Requires `files` scope");

  const prefix = `${auth.userId}/api-files`;
  const { data, error } = await db.storage.from(ATTACH.bucket).list(prefix, { limit: 100, sortBy: { column: "created_at", order: "desc" } });
  if (error) return err(500, "api_error", "Could not list developer files");

  return NextResponse.json(
    {
      object: "list",
      data: (data ?? []).map((item: { id?: string; name: string; created_at?: string; metadata?: { size?: number; mimetype?: string } }) => ({
        id: item.name,
        object: "file",
        filename: item.name.replace(/^[a-f0-9-]+__/, ""),
        bytes: item.metadata?.size ?? 0,
        mime_type: item.metadata?.mimetype ?? "application/octet-stream",
        created_at: item.created_at ?? null,
      })),
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}

export async function POST(req: Request) {
  const auth = await authenticateDeveloperRequest(req);
  if (!auth) return err(401, "authentication_error", "Unauthorized");
  if (!hasDeveloperScope(auth, "files")) return err(403, "permission_error", "Requires `files` scope");

  const form = await req.formData().catch(() => null);
  const file = form?.get("file");
  if (!(file instanceof File)) {
    return err(400, "invalid_request_error", "Send multipart/form-data with field `file`.");
  }

  const checkErr = checkAttachment(file.name, file.size);
  if (checkErr) return err(422, "invalid_request_error", checkErr);

  const buf = Buffer.from(await file.arrayBuffer());
  const detectedType = attachmentType(file.name);
  const magicErr = detectedType ? verifyMagicBytes(detectedType.kind, buf, extOf(file.name)) : "Unsupported file type.";
  if (magicErr) {
    return err(422, "invalid_request_error", magicErr);
  }

  const safeBase = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  const fileId = `${crypto.randomUUID().slice(0, 12)}__${safeBase}`;
  const path = `${auth.userId}/api-files/${fileId}`;

  const { error } = await db.storage.from(ATTACH.bucket).upload(path, buf, {
    contentType: file.type || "application/octet-stream",
    upsert: false,
  });
  if (error) return err(500, "api_error", "Could not store uploaded file.");

  const extracted = await readFileBuffer(file.name, buf, 12_000).catch(() => null);
  return NextResponse.json(
    {
      id: fileId,
      object: "file",
      filename: file.name,
      extension: extOf(file.name),
      bytes: buf.length,
      preview_chars: extracted?.text?.length ?? 0,
      created_at: new Date().toISOString(),
    },
    { status: 201, headers: { "Cache-Control": "no-store" } },
  );
}
