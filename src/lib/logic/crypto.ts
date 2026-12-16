import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * AES-256-GCM for users' own provider keys and sensitive integration tokens.
 * Supports key rotation via LOGIC_BYOK_KEY_V2 (active when set) while decrypting
 * legacy v1 ciphertexts encrypted with LOGIC_BYOK_KEY.
 * Stored format: v1|v2.<iv>.<tag>.<ciphertext> (base64url).
 */
function parseKey(envName: string): Buffer | null {
  const raw = process.env[envName]?.trim();
  if (!raw) return null;
  const key = Buffer.from(raw, "base64");
  if (key.length !== 32) throw new Error("byok_key_invalid");
  return key;
}

function activeEncryptionKey(): { version: "v1" | "v2"; key: Buffer } {
  const v2 = parseKey("LOGIC_BYOK_KEY_V2");
  if (v2) return { version: "v2", key: v2 };
  const v1 = parseKey("LOGIC_BYOK_KEY");
  if (v1) return { version: "v1", key: v1 };
  throw new Error("byok_not_configured");
}

function keyForVersion(version: string): Buffer {
  if (version === "v2") {
    const k = parseKey("LOGIC_BYOK_KEY_V2");
    if (k) return k;
  }
  if (version === "v1") {
    const k = parseKey("LOGIC_BYOK_KEY");
    if (k) return k;
  }
  throw new Error("byok_key_version_unavailable");
}

export function isByokConfigured(): boolean {
  try {
    activeEncryptionKey();
    return true;
  } catch {
    return false;
  }
}

export function encryptSecret(plain: string, userId: string): string {
  const { version, key } = activeEncryptionKey();
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(userId)); // binds the ciphertext to its owner
  const ct = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return [version, iv.toString("base64url"), tag.toString("base64url"), ct.toString("base64url")].join(".");
}

export function decryptSecret(stored: string, userId: string): string {
  const [v, iv, tag, ct] = stored.split(".");
  if ((v !== "v1" && v !== "v2") || !iv || !tag || !ct) throw new Error("byok_ciphertext_invalid");
  const decipher = createDecipheriv("aes-256-gcm", keyForVersion(v), Buffer.from(iv, "base64url"));
  decipher.setAAD(Buffer.from(userId));
  decipher.setAuthTag(Buffer.from(tag, "base64url"));
  return Buffer.concat([decipher.update(Buffer.from(ct, "base64url")), decipher.final()]).toString("utf8");
}
