import "server-only";
import { Readable } from "node:stream";
import { google } from "googleapis";
import { connectedClient, getConnection } from "./account";
import { agreementMarkdown, driveFileName, type AgreementRecord } from "./meet-pure";

export type DriveFolder = "Agreements" | "Careers" | "Invoices" | "Receipts" | "Backups";
const ROOT = "LIT Records";
const FOLDER_MIME = "application/vnd.google-apps.folder";

type Drive = ReturnType<typeof google.drive>;

async function driveClient(): Promise<Drive | null> {
  const conn = await getConnection().catch(() => null);
  if (!conn || !conn.scopes.includes("drive.file")) return null;
  const auth = await connectedClient();
  return auth ? google.drive({ version: "v3", auth }) : null;
}

const q = (v: string) => v.replace(/\\/g, "\\\\").replace(/'/g, "\\'");

async function findOrCreateFolder(drive: Drive, name: string, parent: string | null): Promise<string> {
  const where = `name = '${q(name)}' and mimeType = '${FOLDER_MIME}' and trashed = false${parent ? ` and '${parent}' in parents` : ""}`;
  const found = await drive.files.list({ q: where, fields: "files(id)", pageSize: 1, spaces: "drive" });
  const id = found.data.files?.[0]?.id;
  if (id) return id;
  const made = await drive.files.create({ requestBody: { name, mimeType: FOLDER_MIME, parents: parent ? [parent] : undefined }, fields: "id" });
  if (!made.data.id) throw new Error("drive_folder_failed");
  return made.data.id;
}

/**
 * Save one file under "LIT Records/<folder>" on the connected Google Drive.
 * Skips quietly when Drive isn't connected or the file already exists. Never throws.
 */
export async function saveToDrive(folder: DriveFolder, name: string, content: string | Uint8Array, mimeType: string): Promise<boolean> {
  try {
    const drive = await driveClient();
    if (!drive) return false;
    const root = await findOrCreateFolder(drive, ROOT, null);
    const dir = await findOrCreateFolder(drive, folder, root);
    const exists = await drive.files.list({ q: `name = '${q(name)}' and '${dir}' in parents and trashed = false`, fields: "files(id)", pageSize: 1 });
    if (exists.data.files?.length) return true;
    await drive.files.create({
      requestBody: { name, parents: [dir] },
      media: { mimeType, body: Readable.from(typeof content === "string" ? Buffer.from(content, "utf8") : Buffer.from(content)) },
      fields: "id",
    });
    return true;
  } catch (err) {
    console.warn("[drive] save failed:", err instanceof Error ? err.message : "unknown");
    return false;
  }
}

export async function archiveAgreement(rec: AgreementRecord, folder: "Agreements" | "Careers"): Promise<boolean> {
  return saveToDrive(folder, driveFileName(rec.reference_code, rec.title, "md"), agreementMarkdown(rec), "text/markdown");
}

export async function archivePaymentDocs(docs: { invoiceNumber: string; receiptNumber: string; invoiceBytes: Uint8Array; receiptBytes: Uint8Array }, customer: string): Promise<void> {
  await saveToDrive("Invoices", driveFileName(docs.invoiceNumber, customer, "pdf"), docs.invoiceBytes, "application/pdf");
  await saveToDrive("Receipts", driveFileName(docs.receiptNumber, customer, "pdf"), docs.receiptBytes, "application/pdf");
}

/** A copy of the database. Copies older than 60 days go to the trash of Google Drive; only files of this website are touched. */
export async function saveBackup(name: string, bytes: Uint8Array): Promise<boolean> {
  if (!(await saveToDrive("Backups", name, bytes, "application/gzip"))) return false;
  try {
    const drive = await driveClient();
    if (!drive) return true;
    const dir = await findOrCreateFolder(drive, "Backups", await findOrCreateFolder(drive, ROOT, null)), limit = new Date(Date.now() - 60 * 86_400_000).toISOString();
    const old = await drive.files.list({ q: `'${dir}' in parents and trashed = false and name contains 'LIT-database-' and createdTime < '${limit}'`, fields: "files(id)", pageSize: 50 });
    for (const f of old.data.files ?? []) if (f.id) await drive.files.update({ fileId: f.id, requestBody: { trashed: true } });
  } catch (err) {
    console.warn("[drive] old backups were not cleaned:", err instanceof Error ? err.message : "unknown");
  }
  return true;
}
