import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import { findIssuedDocument, SHA256_HEX } from "@/lib/agreements/verify-hash";

export const dynamic = "force-dynamic";

const bodySchema = z.object({
  hash: z
    .string()
    .trim()
    .transform((v) => v.toLowerCase())
    .pipe(z.string().regex(SHA256_HEX, "A SHA-256 digest is exactly 64 characters, 0-9 and a-f.")),
});

/**
 * Public verification of a LIT-issued SHA-256 digest. Responds the same way
 * (200, verified: false) for anything not issued by LIT, so the endpoint
 * cannot be used to tell drafts from unknown hashes.
 */
export async function POST(req: NextRequest) {
  const ip = clientIp(req);
  if (!(await rateLimit(`verify-hash:${ip}`, 20, 10 * 60_000))) {
    return NextResponse.json({ verified: false, error: "Too many checks. Please wait a few minutes." }, { status: 429 });
  }

  const parsed = bodySchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { verified: false, error: parsed.error.issues[0]?.message ?? "Invalid digest." },
      { status: 400 }
    );
  }

  try {
    const document = await findIssuedDocument(parsed.data.hash);
    return NextResponse.json(
      document ? { verified: true, document } : { verified: false },
      { headers: { "cache-control": "no-store" } }
    );
  } catch (err) {
    console.error("[verify-hash] lookup failed", err);
    return NextResponse.json({ verified: false, error: "Verification is temporarily unavailable." }, { status: 503 });
  }
}
