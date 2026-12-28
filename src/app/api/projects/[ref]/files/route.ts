import { NextResponse } from 'next/server';
import { z } from 'zod';
import { openEngagement } from '@/lib/engagements/access';
import { FILE_KINDS, projectFilePlace, saveProjectFile } from '@/lib/projects/files';
import { bodyOf, gate, refuse } from '@/lib/projects/http';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const Place = z.object({ type: z.string().max(100), size: z.number().int().positive() });
/** Our host takes at most this much in one request. Larger files go straight to the folder (the first way). */
const DIRECT = 4 * 1024 * 1024;

/**
 * A file for a project, in two ways. JSON { type, size }: the answer { ok, name, url } is a place, and the browser sends
 * the file there with PUT. Or multipart with the field "file" up to 4 MB: the answer is { ok, name }.
 */
export async function POST(req: Request, { params }: { params: Promise<{ ref: string }> }) {
  const stop = await gate(req, 'project-files', 60);
  if (stop) return stop;
  const open = await openEngagement((await params).ref);
  if (!open || open.viewer.kind === 'staff') return refuse(404, 'Project not found.');
  if (req.headers.get('content-type')?.startsWith('multipart/form-data')) {
    if (Number(req.headers.get('content-length') ?? 0) > DIRECT + 10_000) return refuse(413, 'This file is too large. Please choose one below 4 MB.');
    const file = (await req.formData().catch(() => null))?.get('file');
    if (!(file instanceof File) || !FILE_KINDS[file.type]) return refuse(400, 'Please choose a picture, a PDF, a Word file, a ZIP file or a short video (MP4).');
    const saved = await saveProjectFile(open.row.id, Buffer.from(await file.arrayBuffer()), file.type);
    return NextResponse.json(saved, { status: saved.ok ? 200 : 503 });
  }
  const place = Place.safeParse(await bodyOf(req));
  if (!place.success) return refuse(400, 'Please choose a file.');
  const made = await projectFilePlace(open.row.id, place.data.type, place.data.size);
  return NextResponse.json(made, { status: made.ok ? 200 : 400 });
}
