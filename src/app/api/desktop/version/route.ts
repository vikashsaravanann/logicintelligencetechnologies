import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export function GET() {
  return NextResponse.json(
    {
      version: "1.0.0",
      releasedAt: "2026-12-17",
      notes: [
        "Native Desktop Permissions acceptance card & macOS/Windows notifications",
        "Animated Liquid Glass & Kinetic Avatar Studio",
        "Granular Quiet Hours, Reusable Tasks, Custom Assistants & Problem Reporter",
      ],
      downloadsUrl: "/downloads",
    },
    { headers: { "Cache-Control": "no-store" } },
  );
}
