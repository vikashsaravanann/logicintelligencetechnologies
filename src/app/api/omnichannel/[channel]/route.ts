import { after, NextResponse } from "next/server";
import { isOmnichannelChannel, validateOutboundDispatch } from "@/lib/omnichannel/adapters";
import { handleInbound, metaHandshake, parseInstagram, parseTelegram, parseWhatsApp, parseWhatsAppStatuses, takeDeliveries, verifyInstagramSignature, verifyMetaSignature, verifyTelegram } from "@/lib/omnichannel/channels";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** WhatsApp and Instagram (Meta) webhook verification handshake. */
export async function GET(request: Request, context: { params: Promise<{ channel: string }> }) {
  const { channel } = await context.params;
  if (channel !== "whatsapp" && channel !== "instagram") return new NextResponse("Not found", { status: 404 });
  const challenge = metaHandshake(channel, new URL(request.url));
  if (challenge === null) return new NextResponse("Forbidden", { status: 403 });
  return new NextResponse(challenge, { status: 200, headers: { "content-type": "text/plain" } });
}

export async function POST(request: Request, context: { params: Promise<{ channel: string }> }) {
  const { channel } = await context.params;

  // Telegram Bot API webhook: answer 200 at once, reply in the background.
  if (channel === "telegram") {
    if (!verifyTelegram(request)) return NextResponse.json({ ok: false }, { status: 401 });
    const update = await request.json().catch(() => null);
    const msg = parseTelegram(update);
    if (msg) after(() => handleInbound(msg));
    return NextResponse.json({ ok: true });
  }

  // WhatsApp Cloud API webhook, signed by Meta with the app secret.
  if (channel === "whatsapp") {
    const raw = await request.text();
    if (!verifyMetaSignature(raw, request.headers.get("x-hub-signature-256"))) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }
    let payload: unknown = null;
    try {
      payload = JSON.parse(raw);
    } catch {
      return NextResponse.json({ ok: true });
    }
    const messages = parseWhatsApp(payload), reports = parseWhatsAppStatuses(payload).filter((d) => d.status !== "sent");
    if (messages.length || reports.length) after(async () => { await takeDeliveries(reports); for (const m of messages) await handleInbound(m); });
    return NextResponse.json({ ok: true });
  }

  // Instagram Direct webhook, signed by Meta.
  if (channel === "instagram") {
    const raw = await request.text();
    if (!verifyInstagramSignature(raw, request.headers.get("x-hub-signature-256"))) {
      return NextResponse.json({ ok: false }, { status: 401 });
    }
    let payload: unknown = null;
    try {
      payload = JSON.parse(raw);
    } catch {
      return NextResponse.json({ ok: true });
    }
    const messages = parseInstagram(payload);
    if (messages.length) after(async () => { for (const m of messages) await handleInbound(m); });
    return NextResponse.json({ ok: true });
  }

  if (!isOmnichannelChannel(channel)) {
    return NextResponse.json(
      { error: { type: "not_found_error", message: `Unsupported channel "${channel}".` } },
      { status: 404 },
    );
  }

  const secret = process.env.OMNICHANNEL_WEBHOOK_SECRET?.trim();
  const provided = request.headers.get("x-lit-webhook-secret")?.trim() ?? "";
  if (!secret || provided !== secret) {
    return NextResponse.json(
      { error: { type: "authentication_error", message: "Valid webhook signature is required." } },
      { status: 401 },
    );
  }

  let body: {
    senderId?: unknown;
    text?: unknown;
    consentGranted?: unknown;
    whatsappWindowOpen?: unknown;
    orderUpdateTemplate?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { type: "invalid_request_error", message: "Invalid JSON payload." } },
      { status: 400 },
    );
  }

  if (typeof body.senderId !== "string" || !body.senderId.trim() || typeof body.text !== "string") {
    return NextResponse.json(
      { error: { type: "invalid_request_error", message: "senderId and text are required." } },
      { status: 400 },
    );
  }

  const dispatch = validateOutboundDispatch({
    channel,
    senderId: body.senderId.trim(),
    text: body.text,
    consentGranted: body.consentGranted === true,
    whatsappWindowOpen: typeof body.whatsappWindowOpen === "boolean" ? body.whatsappWindowOpen : true,
    orderUpdateTemplate: typeof body.orderUpdateTemplate === "string" ? body.orderUpdateTemplate : undefined,
  });

  if (!dispatch.allowed) {
    return NextResponse.json(
      { error: { type: "permission_error", code: dispatch.reason, message: "Channel consent or window policy blocked dispatch." } },
      { status: 403 },
    );
  }

  return NextResponse.json({
    ok: true,
    channel,
    routed_via: "https://api.logicintelligencetechnologies.in/v1/chat/completions",
  });
}
