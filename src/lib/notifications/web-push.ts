import "server-only";
import crypto from "node:crypto";

export type PushSubscriptionInput = {
  endpoint: string;
  keys?: {
    p256dh?: string;
    auth?: string;
  };
};

function base64UrlEncode(buf: Buffer): string {
  return buf
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(str: string): Buffer {
  const padded = str.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (str.length % 4)) % 4);
  return Buffer.from(padded, "base64");
}

function createVapidJwt(audience: string, subject: string, publicKeyB64: string, privateKeyB64: string): string {
  const header = base64UrlEncode(Buffer.from(JSON.stringify({ typ: "JWT", alg: "ES256" })));
  const exp = Math.floor(Date.now() / 1000) + 12 * 3600;
  const payload = base64UrlEncode(Buffer.from(JSON.stringify({ aud: audience, exp, sub: subject })));
  const signingInput = `${header}.${payload}`;

  const pubBytes = base64UrlDecode(publicKeyB64);
  const privBytes = base64UrlDecode(privateKeyB64);
  if (pubBytes.length !== 65 || privBytes.length !== 32) {
    throw new Error("Invalid VAPID key dimensions");
  }
  const jwk = {
    kty: "EC",
    crv: "P-256",
    x: base64UrlEncode(pubBytes.subarray(1, 33)),
    y: base64UrlEncode(pubBytes.subarray(33, 65)),
    d: base64UrlEncode(privBytes),
  };
  const keyObj = crypto.createPrivateKey({ key: jwk, format: "jwk" });
  const sig = crypto.sign("sha256", Buffer.from(signingInput), {
    key: keyObj,
    dsaEncoding: "ieee-p1363",
  });
  return `${signingInput}.${base64UrlEncode(sig)}`;
}

/**
 * Pure Node.js RFC 8291 (`aes128gcm`) Web Push encryptor & sender (zero external packages).
 */
export async function sendWebPushMessage(
  subscription: PushSubscriptionInput,
  payloadObj: Record<string, unknown>,
): Promise<{ ok: boolean; status: number; expired?: boolean }> {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY?.trim() || process.env.VAPID_PUBLIC_KEY?.trim();
  const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
  const subject = process.env.VAPID_SUBJECT?.trim() || "mailto:support@logicintelligencetechnologies.in";

  if (!publicKey || !privateKey || !subscription.endpoint || !subscription.keys?.p256dh || !subscription.keys?.auth) {
    return { ok: false, status: 0 };
  }

  const clientPub = base64UrlDecode(subscription.keys.p256dh);
  const clientAuth = base64UrlDecode(subscription.keys.auth);

  const ecdh = crypto.createECDH("prime256v1");
  ecdh.generateKeys();
  const serverPub = ecdh.getPublicKey();
  const sharedSecret = ecdh.computeSecret(clientPub);

  // IKM via HKDF(salt=clientAuth, ikm=sharedSecret, info="WebPush: info\0" || clientPub || serverPub)
  const webpushInfo = Buffer.concat([Buffer.from("WebPush: info\0", "utf8"), clientPub, serverPub]);
  const ikm = Buffer.from(crypto.hkdfSync("sha256", sharedSecret, clientAuth, webpushInfo, 32));

  const salt = crypto.randomBytes(16);
  const cek = Buffer.from(crypto.hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: aes128gcm\0", "utf8"), 16));
  const nonce = Buffer.from(crypto.hkdfSync("sha256", ikm, salt, Buffer.from("Content-Encoding: nonce\0", "utf8"), 12));

  const plaintext = Buffer.concat([Buffer.from(JSON.stringify(payloadObj), "utf8"), Buffer.from([2])]);
  const cipher = crypto.createCipheriv("aes-128-gcm", cek, nonce);
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final(), cipher.getAuthTag()]);

  const rs = Buffer.alloc(4);
  rs.writeUInt32BE(4096, 0);
  const body = Buffer.concat([salt, rs, Buffer.from([serverPub.length]), serverPub, ciphertext]);

  const url = new URL(subscription.endpoint);
  const jwt = createVapidJwt(url.origin, subject, publicKey, privateKey);

  const res = await fetch(subscription.endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Encoding": "aes128gcm",
      TTL: "86400",
      Authorization: `vapid t=${jwt}, k=${publicKey}`,
    },
    body,
  });

  return {
    ok: res.ok,
    status: res.status,
    expired: res.status === 404 || res.status === 410,
  };
}
