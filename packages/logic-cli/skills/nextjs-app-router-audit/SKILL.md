---
name: Next.js App Router Audit
description: Audit Next.js 16 App Router pages, route handlers, dynamic exports, server/client boundaries, and streaming headers.
---
# Next.js App Router Audit

1. Verify every Server Component avoids `useState`, `useEffect`, or browser globals (`window`, `localStorage`).
2. Confirm API routes that bypass static rendering declare `export const dynamic = "force-dynamic"` and `export const runtime = "nodejs"` when using Node APIs.
3. For SSE endpoints, set `Content-Type: text/event-stream; charset=utf-8`, `Cache-Control: no-cache, no-transform`, and `X-Accel-Buffering: no`.
4. Never use `<img>` blindly when `next/image` dimensions and responsive constraints are required.
