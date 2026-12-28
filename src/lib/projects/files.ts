/** Files of a project: texts and pictures of the client, pictures of our progress. They lie in a private folder of the project. */
import 'server-only';
import crypto from 'node:crypto';
import { recordFailure } from '@/lib/ops/failure';
import { supabaseAdmin } from '@/lib/supabase/admin';
import { FILE_NAME } from './answers';
import { loadProject } from './engine';

export const PROJECT_FILES = 'project-files';
export const FILE_KINDS: Readonly<Record<string, string>> = {
  'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf', 'application/zip': 'zip', 'application/x-zip-compressed': 'zip', 'video/mp4': 'mp4',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx',
};
export const MAX_FILE_BYTES = 25 * 1024 * 1024;
const WRONG = 'Please choose a picture, a PDF, a Word file, a ZIP file or a short video (MP4) up to 25 MB.';

/** A place for one file. The browser sends it straight to the private folder; the folder checks size and kind again. */
export async function projectFilePlace(projectId: string, mime: string, size: number): Promise<{ ok: true; name: string; url: string } | { ok: false; error: string }> {
  const ending = FILE_KINDS[mime];
  if (!ending || !(size > 0) || size > MAX_FILE_BYTES) return { ok: false, error: WRONG };
  const name = `${crypto.randomUUID()}.${ending}`, { data, error } = await supabaseAdmin.storage.from(PROJECT_FILES).createSignedUploadUrl(`${projectId}/${name}`);
  if (error || !data) {
    await recordFailure('file of a project', error);
    return { ok: false, error: 'The file could not be sent just now. Please try again.' };
  }
  return { ok: true, name, url: data.signedUrl };
}
/** Saves a file that we hold already. The caller has checked who sends it. The same picture twice gets the same name. */
export async function saveProjectFile(ref: string, bytes: Buffer, mime: string): Promise<{ ok: true; name: string } | { ok: false; error: string }> {
  const ending = FILE_KINDS[mime];
  if (!ending || !bytes.length || bytes.length > MAX_FILE_BYTES) return { ok: false, error: WRONG };
  try {
    const p = await loadProject(ref);
    if (!p) return { ok: false, error: 'Project not found.' };
    const h = crypto.createHash('sha256').update(bytes).digest('hex'), name = `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}.${ending}`;
    const { error } = await supabaseAdmin.storage.from(PROJECT_FILES).upload(`${p.row.id}/${name}`, bytes, { contentType: mime === 'application/x-zip-compressed' ? 'application/zip' : mime, upsert: true });
    if (error) throw new Error(error.message);
    return { ok: true, name };
  } catch (error) {
    await recordFailure('file of a project', error);
    return { ok: false, error: 'The file could not be saved. Please try again.' };
  }
}
/** An address for ten minutes. The caller has checked who asks. */
export async function projectFileUrl(projectId: string, name: string): Promise<string | null> {
  if (!FILE_NAME.test(name)) return null;
  const { data } = await supabaseAdmin.storage.from(PROJECT_FILES).createSignedUrl(`${projectId}/${name}`, 600);
  return data?.signedUrl ?? null;
}
