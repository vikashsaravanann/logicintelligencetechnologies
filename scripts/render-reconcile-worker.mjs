import http from "node:http";

const TARGET_URL =
  process.env.LIT_RECONCILE_URL ||
  "https://www.logicintelligencetechnologies.in/api/internal/payments/reconcile";
const CRON_SECRET = process.env.CRON_SECRET || "";
const INTERVAL_MS = Number(process.env.RECONCILE_INTERVAL_MS || 30000);

let lastResult = null;
let lastRunAt = null;
let runCount = 0;

async function runReconciliation() {
  runCount++;
  lastRunAt = new Date().toISOString();
  try {
    const headers = {
      "User-Agent": "LIT-Render-Reconcile-Worker/1.0",
      "x-vercel-cron": "1",
    };
    if (CRON_SECRET) {
      headers["Authorization"] = `Bearer ${CRON_SECRET}`;
    }
    const response = await fetch(TARGET_URL, { method: "GET", headers });
    const data = await response.json().catch(() => ({}));
    lastResult = { status: response.status, ok: response.ok, data, at: lastRunAt, runCount };
    console.log(`[${lastRunAt}] LIT Reconcile #${runCount}: HTTP ${response.status}`, data);
  } catch (error) {
    lastResult = {
      status: 0,
      ok: false,
      error: error instanceof Error ? error.message : String(error),
      at: lastRunAt,
      runCount,
    };
    console.error(`[${lastRunAt}] LIT Reconcile #${runCount} Failed:`, error);
  }
}

runReconciliation();
const timer = setInterval(runReconciliation, INTERVAL_MS);

const server = http.createServer((req, res) => {
  if (req.url === "/health" || req.url === "/") {
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(
      JSON.stringify(
        {
          service: "lit-reconcile-worker",
          status: "healthy",
          uptimeSeconds: Math.floor(process.uptime()),
          lastRunAt,
          runCount,
          lastResult,
        },
        null,
        2
      )
    );
    return;
  }
  if (req.url === "/trigger") {
    runReconciliation();
    res.writeHead(200, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ triggered: true, at: new Date().toISOString() }));
    return;
  }
  res.writeHead(404, { "Content-Type": "text/plain" });
  res.end("Not Found");
});

const PORT = process.env.PORT || 10000;
server.listen(PORT, () => {
  console.log(`LIT 24/7 iCloud Payment Reconcile Worker running on port ${PORT} (${INTERVAL_MS}ms interval)...`);
});

process.on("SIGTERM", () => {
  clearInterval(timer);
  server.close(() => process.exit(0));
});
