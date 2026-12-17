import { NextResponse } from "next/server";
import { z } from "zod";
import { ATTACH } from "@/config/logic-attachments";
import { readFileBuffer } from "@/lib/logic/attachments";
import { db, getSignedInUser } from "@/lib/logic/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "private, no-store" };
const Id = z.string().uuid();
const storage = supabaseAdmin.storage.from(ATTACH.bucket);

type Ctx = { params: Promise<{ id: string }> };

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._ -]/g, "_").trim().slice(0, 180) || "document.txt";
}

/** List uploaded knowledge files for one project. */
export async function GET(_req: Request, { params }: Ctx) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const id = Id.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data: project } = await db
    .from("logic_projects")
    .select("id")
    .eq("id", id.data)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!project) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data: files, error } = await db
    .from("logic_project_files")
    .select("id, file_name, mime_type, size_bytes, summary, created_at")
    .eq("project_id", id.data)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return NextResponse.json({ error: "Could not load project files" }, { status: 500 });
  return NextResponse.json({ files: files ?? [] }, { headers: noStore });
}

/** Upload and index a PDF, DOCX, TXT, MD, CSV, JSON, code file, or image into the project knowledge base. */
export async function POST(request: Request, { params }: Ctx) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const id = Id.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const { data: project } = await db
    .from("logic_projects")
    .select("id")
    .eq("id", id.data)
    .eq("user_id", user.id)
    .maybeSingle();
  if (!project) return NextResponse.json({ error: "Project not found" }, { status: 404 });

  const { count } = await db
    .from("logic_project_files")
    .select("id", { count: "exact", head: true })
    .eq("project_id", id.data)
    .eq("user_id", user.id);
  if ((count ?? 0) >= 40) {
    return NextResponse.json({ error: "This project already has 40 knowledge files. Remove one to add another." }, { status: 409 });
  }

  let fileName = "";
  let mimeType = "application/octet-stream";
  let buf: Buffer;

  const contentType = request.headers.get("content-type") ?? "";
  if (contentType.includes("multipart/form-data")) {
    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Please attach a file to upload." }, { status: 422 });
    }
    fileName = sanitizeFileName(file.name);
    mimeType = file.type || mimeType;
    buf = Buffer.from(await file.arrayBuffer());
  } else {
    const body = (await request.json().catch(() => null)) as { fileName?: string; textContent?: string } | null;
    if (!body?.fileName || typeof body.textContent !== "string") {
      return NextResponse.json({ error: "Missing file payload." }, { status: 422 });
    }
    fileName = sanitizeFileName(body.fileName);
    mimeType = "text/plain";
    buf = Buffer.from(body.textContent, "utf8");
  }

  if (buf.length === 0 || buf.length > ATTACH.maxBytes) {
    return NextResponse.json({ error: "Files must be between 1 byte and 10 MB." }, { status: 422 });
  }

  const parsed = await readFileBuffer(fileName, buf, 45_000);
  if (parsed.error) {
    return NextResponse.json({ error: `${fileName}: ${parsed.error}` }, { status: 422 });
  }

  const extractedText = parsed.text?.trim() || (parsed.image ? `[Image Knowledge Asset: ${fileName}]` : "");
  const summary = extractedText.replace(/\s+/g, " ").slice(0, 320);
  const storagePath = `${user.id}/projects/${id.data}/${crypto.randomUUID()}-${fileName}`;

  const { error: uploadErr } = await storage.upload(storagePath, buf, {
    contentType: mimeType,
    upsert: false,
  });
  if (uploadErr) {
    return NextResponse.json({ error: "Could not store the file securely. Please retry." }, { status: 500 });
  }

  const now = new Date().toISOString();
  const { data: inserted, error: insertErr } = await db
    .from("logic_project_files")
    .insert({
      project_id: id.data,
      user_id: user.id,
      file_name: fileName,
      mime_type: mimeType,
      size_bytes: buf.length,
      storage_path: storagePath,
      extracted_text: extractedText,
      summary,
    })
    .select("id, file_name, mime_type, size_bytes, summary, created_at")
    .single();

  if (insertErr || !inserted) {
    await storage.remove([storagePath]).catch(() => undefined);
    return NextResponse.json({ error: "Could not save file metadata." }, { status: 500 });
  }

  await db.from("logic_projects").update({ updated_at: now }).eq("id", id.data).eq("user_id", user.id);
  return NextResponse.json({ file: inserted }, { status: 201, headers: noStore });
}

/** Delete one knowledge file from a project (removes DB row + Storage object). */
export async function DELETE(request: Request, { params }: Ctx) {
  const user = await getSignedInUser();
  if (!user) return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  const id = Id.safeParse((await params).id);
  if (!id.success) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const url = new URL(request.url);
  let rawFileId = url.searchParams.get("fileId");
  if (!rawFileId) {
    const body = (await request.json().catch(() => null)) as { fileId?: string } | null;
    rawFileId = body?.fileId ?? null;
  }
  const fileId = Id.safeParse(rawFileId);
  if (!fileId.success) return NextResponse.json({ error: "Invalid file id" }, { status: 422 });

  const { data: fileRow } = await db
    .from("logic_project_files")
    .select("id, storage_path")
    .eq("id", fileId.data)
    .eq("project_id", id.data)
    .eq("user_id", user.id)
    .maybeSingle();

  if (!fileRow) return NextResponse.json({ error: "File not found" }, { status: 404 });

  await db.from("logic_project_files").delete().eq("id", fileId.data).eq("user_id", user.id);
  const path = (fileRow as { storage_path?: string }).storage_path;
  if (path) await storage.remove([path]).catch(() => undefined);

  return NextResponse.json({ ok: true }, { headers: noStore });
}
