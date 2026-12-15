import { NextResponse } from "next/server";
import { z } from "zod";
import { clientIp, rateLimit } from "@/lib/ai/rate-limit";
import {
  ALLOWED_IMAGE_MIME,
  MAX_IMAGE_BYTES,
  MAX_OBJECTIVE_CHARS,
  analyzeWithVision,
  decodedImageBytes,
  outOfScopeRefusal,
} from "@/lib/groundline/analyze";

export const runtime = "nodejs";
export const maxDuration = 60;

const Body = z.object({
  objective: z.string().trim().min(1, "objective must not be empty").max(MAX_OBJECTIVE_CHARS),
  mime_type: z.enum(ALLOWED_IMAGE_MIME),
  // Base64 of a 4 MiB image is about 5.6 million characters.
  image_base64: z.string().min(16).max(5_700_000),
});

/** Groundline Studio: analyze one still image against a typed objective. */
export async function POST(request: Request) {
  const cid = crypto.randomUUID().replace(/-/g, "").slice(0, 12);
  const headers = { "X-Correlation-ID": cid, "Cache-Control": "no-store" };

  if (!(await rateLimit(`groundline:analyze:${clientIp(request)}`, 8, 10 * 60 * 1000))) {
    return NextResponse.json({ detail: "Too many analyses from this network. Please wait a few minutes." }, { status: 429, headers });
  }

  const parsed = Body.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ detail: parsed.error.issues[0]?.message ?? "Invalid request" }, { status: 422, headers });
  }
  const { objective, mime_type, image_base64 } = parsed.data;
  const bytes = decodedImageBytes(image_base64);
  if (bytes === null || bytes === 0) {
    return NextResponse.json({ detail: "image_base64 is not valid base64 image data" }, { status: 422, headers });
  }
  if (bytes > MAX_IMAGE_BYTES) {
    return NextResponse.json({ detail: `image is ${bytes} bytes, over the ${MAX_IMAGE_BYTES} byte ceiling` }, { status: 422, headers });
  }

  const refusal = outOfScopeRefusal(objective);
  if (refusal) {
    return NextResponse.json(
      {
        status: "refused", mode: "UNAVAILABLE", model: "none", objective_length: objective.length, facts: [],
        overall_confidence: 0, usage: { input_tokens: 0, output_tokens: 0, total_tokens: 0, estimated_cost_usd: 0 },
        elapsed_ms: 0, target_found: false, target_region: null, target_phrase: null, refusal_message: refusal,
      },
      { headers },
    );
  }

  try {
    const result = await analyzeWithVision({ objective, mimeType: mime_type, imageBase64: image_base64 });
    return NextResponse.json(result, { headers });
  } catch (error) {
    console.warn("[groundline] analyze failed", cid, error instanceof Error ? error.message : "unknown");
    return NextResponse.json({ detail: "The vision model is unavailable right now. Please try again shortly." }, { status: 502, headers });
  }
}
