// Groundline's API now runs inside the LIT website, on the same origin.
export const API_BASE = "/api/groundline";

// These ceilings mirror src/lib/groundline/analyze.ts. Keep them in sync.
export const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MiB
export const MAX_OBJECTIVE_CHARS = 500;
export const ALLOWED_MIME = ["image/png", "image/jpeg", "image/webp"] as const;
export type AllowedMime = (typeof ALLOWED_MIME)[number];

// Snapshots/uploads are resized in the browser before they ever leave the page.
export const SNAPSHOT_MIME: AllowedMime = "image/jpeg";
export const SNAPSHOT_MAX_EDGE = 1280; // longest side, pixels

// Bounded wait for the vision model. Never auto-retry: each request uses quota.
export const ANALYZE_TIMEOUT_MS = 60_000;
export const GROUND_TIMEOUT_MS = 60_000;
// Access-code entry is hidden unless a separately restricted preview build opts in.
export const GROUNDING_LIVE_PREVIEW_ENABLED = process.env.NEXT_PUBLIC_GROUNDING_LIVE_PREVIEW_ENABLED === "1";
