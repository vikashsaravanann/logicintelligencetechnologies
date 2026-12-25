import { NextRequest, NextResponse } from "next/server";
import { getDigitalAgreementByToken, type DigitalAgreementRecord } from "@/lib/agreements/db";
import { partyImageKind, type PartyImageKind } from "@/lib/agreements/party-image";
import { circlePicture, removePartyImage, savePartyImage } from "@/lib/agreements/party-image-store";
import { signerGate } from "@/lib/agreements/signing-gate";
import { recordFailure } from "@/lib/ops/failure";
import { limitByIp } from "@/lib/security/rate-limit-response";
import { createServerClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 4 * 1024 * 1024;
const TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const refuse = (error: string, status: number) => NextResponse.json({ error }, { status });

type Allowed = { record: DigitalAgreementRecord; kind: PartyImageKind; answer?: undefined } | { answer: NextResponse };

/** Only the person who signs can add or remove the picture, and only until the agreement is signed. */
async function allowed(req: NextRequest, token: string): Promise<Allowed> {
  const limited = await limitByIp(req, "agreement-image", 12);
  if (limited) return { answer: limited };
  const record = await getDigitalAgreementByToken(token);
  if (!record) return { answer: refuse("Agreement not found.", 404) };
  const supabase = await createServerClient();
  const { data } = await supabase.auth.getUser();
  if (signerGate(data.user?.email ?? null, record.recipient_email) !== "ok") return { answer: refuse(`Please sign in with ${record.recipient_email} first.`, 403) };
  if (record.status === "signed") return { answer: refuse("This agreement is signed, so the picture can no longer be changed.", 409) };
  const kind = partyImageKind(record);
  return kind ? { record, kind } : { answer: refuse("This agreement does not need a picture.", 409) };
}

export async function POST(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  const gate = await allowed(req, (await context.params).token);
  if (gate.answer) return gate.answer;
  const file = await req.formData().then((form) => form.get("image"), () => null);
  if (!(file instanceof File) || !TYPES.has(file.type) || file.size < 1 || file.size > MAX_BYTES) return refuse("Please choose a PNG, JPEG or WebP picture of at most 4 MB.", 422);
  let png: Buffer;
  try {
    png = await circlePicture(Buffer.from(await file.arrayBuffer()), gate.kind);
  } catch {
    return refuse("This picture could not be read. Please choose another PNG, JPEG or WebP file.", 422);
  }
  try {
    await savePartyImage(gate.record.id, png);
  } catch (error) {
    await recordFailure("agreement picture", error);
    return refuse("The picture could not be saved. Please try again.", 503);
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ token: string }> }) {
  const gate = await allowed(req, (await context.params).token);
  if (gate.answer) return gate.answer;
  try {
    await removePartyImage(gate.record.id);
  } catch (error) {
    await recordFailure("agreement picture", error);
    return refuse("The picture could not be removed. Please try again.", 503);
  }
  return NextResponse.json({ ok: true });
}
