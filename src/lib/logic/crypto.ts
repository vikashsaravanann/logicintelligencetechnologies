import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * AES-256-GCM for users' own provider keys. LOGIC_BYOK_KEY is a base64 32-byte
 * secret held only in server env. Stored format: v1.<iv>.<tag>.<ciphertext> (base64url).
 */
function masterKey(): Buffer {
  const raw = process.env.LOGIC_BYOK_KEY?.trim();
  if (!raw) throw new Error("byok_not_configured");
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("byok_key_invalid");
  return key;
}

export function isByokConfigured(): boolean {
  try {
    masterKey();
    return true;
  } catch {
    return false;
  }
}

export function encryptSecret(plain: string, userId: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", masterKey(), iv);
  cipher.setAAD(Buffer.from(userId)); // binds the ciphertext to its owner
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ["v1", iv.toString("base64url"), tag.toString("base64url"), ct.toString("base64url")].join(".");
}

export function decryptSecret(stored: string, userId: string): string {
  const [v, iv, tag, ct] = stored.split(".");
  if (v !== "v1" || !iv || !tag || !ct) throw new Error("byok_ciphertext_invalid");
  const decipher = createDecipheriv("aes-256-gcm", masterKey(), Buffer.from(iv, "base64url"));
  decipher.setAAD(Buffer.from(userId));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ct, "base64url")), decipher.final()]).toString("utf8");
}
