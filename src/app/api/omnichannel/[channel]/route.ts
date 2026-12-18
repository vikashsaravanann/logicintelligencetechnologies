import { NextResponse } from "next/server";
import { isOmnichannelChannel, validateOutboundDispatch } from "@/lib/omnichannel/adapters";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request, context: { params: Promise<{ channel: string }> }) {
  const { channel } = await context.params;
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
