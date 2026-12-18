import { NextResponse } from "next/server";
import { apiCorsOptions, withApiCors } from "@/lib/logic/api-cors";
import { looksLikeApiKey } from "@/lib/logic/api-keys";
import { AUDIO_STT_RETAIL_MICRO_USD_PER_HOUR, AUDIO_STT_RETAIL_PAISE_PER_HOUR } from "@/lib/money/api-pricing";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_AUDIO_BYTES = 25 * 1024 * 1024;
const GROQ_STT_URL = "https://api.groq.com/openai/v1/audio/transcriptions";
const STT_MODEL_PRIMARY = "whisper-large-v3-turbo";

export async function POST(request: Request) {
  const auth = request.headers.get("authorization") ?? "";
  const apiKey = auth.toLowerCase().startsWith("bearer ") ? auth.slice(7).trim() : "";
  if (!looksLikeApiKey(apiKey)) {
    return withApiCors(
      request,
      NextResponse.json(
        { error: { type: "authentication_error", message: "Provide a valid lsi_live_ Bearer API key." } },
        { status: 401 },
      ),
      ["POST"],
    );
  }

  const groqKey = process.env.GROQ_API_KEY?.trim();
  if (!groqKey) {
    return withApiCors(
      request,
      NextResponse.json(
        { error: { type: "service_unavailable_error", message: "Audio transcription backend is not configured." } },
        { status: 503 },
      ),
      ["POST"],
    );
  }

  let incoming: FormData;
  try {
    incoming = await request.formData();
  } catch {
    return withApiCors(
      request,
      NextResponse.json(
        { error: { type: "invalid_request_error", message: "Expected multipart/form-data with a file field." } },
        { status: 400 },
      ),
      ["POST"],
    );
  }

  const file = incoming.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return withApiCors(
      request,
      NextResponse.json({ error: { type: "invalid_request_error", message: "Missing audio file." } }, { status: 400 }),
      ["POST"],
    );
  }

  if (file.size > MAX_AUDIO_BYTES) {
    return withApiCors(
      request,
      NextResponse.json({ error: { type: "invalid_request_error", message: "Audio file exceeds 25 MB limit." } }, { status: 413 }),
      ["POST"],
    );
  }

  const outbound = new FormData();
  outbound.set("file", file);
  outbound.set("model", STT_MODEL_PRIMARY);
  const language = incoming.get("language");
  if (typeof language === "string" && language.trim()) {
    outbound.set("language", language.trim());
  }

  try {
    const upstream = await fetch(GROQ_STT_URL, {
      method: "POST",
      headers: { Authorization: `Bearer ${groqKey}` },
      body: outbound,
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) {
      return withApiCors(
        request,
        NextResponse.json(
          { error: { type: "upstream_error", message: "Transcription failed upstream." } },
          { status: upstream.status >= 500 ? 502 : upstream.status },
        ),
        ["POST"],
      );
    }
    return withApiCors(
      request,
      NextResponse.json(
        {
          ...data,
          billing_rate: {
            retail_micro_usd_per_hour: AUDIO_STT_RETAIL_MICRO_USD_PER_HOUR,
            retail_paise_per_hour: AUDIO_STT_RETAIL_PAISE_PER_HOUR,
          },
        },
        { headers: { "Cache-Control": "no-store" } },
      ),
      ["POST"],
    );
  } catch {
    return withApiCors(
      request,
      NextResponse.json(
        { error: { type: "upstream_error", message: "Could not reach transcription backend." } },
        { status: 502 },
      ),
      ["POST"],
    );
  }
}

export function OPTIONS(request: Request) {
  return apiCorsOptions(request, ["POST"]);
}
