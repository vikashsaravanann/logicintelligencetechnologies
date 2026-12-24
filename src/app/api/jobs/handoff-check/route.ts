import { NextResponse } from "next/server";
import { runHandoffReminders } from "@/lib/omnichannel/channels";
import { withQStashSignature } from "@/lib/qstash/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Runs 2, 20 and 24 hours after someone asked for a person. It does nothing when a person has already answered. */
export const POST = withQStashSignature("/api/jobs/handoff-check", async () => NextResponse.json({ ok: true, ...(await runHandoffReminders()) }));
