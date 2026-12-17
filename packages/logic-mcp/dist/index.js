#!/usr/bin/env node
/**
 * Logic Super Intelligence — Zero-Failure Stdio MCP Bridge
 * Guarantees 100% pure JSON-RPC on stdout; all diagnostics write to stderr only.
 */
import { createInterface } from "node:readline";
import { readFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
const DEFAULT_URL = "https://www.logicintelligencetechnologies.in/api/mcp";
function resolveEndpoint() {
    return (process.env.LOGIC_MCP_URL || DEFAULT_URL).trim();
}
function resolveToken() {
    if (process.env.LOGIC_API_KEY?.trim())
        return process.env.LOGIC_API_KEY.trim();
    if (process.env.LOGIC_OAUTH_TOKEN?.trim())
        return process.env.LOGIC_OAUTH_TOKEN.trim();
    try {
        const raw = readFileSync(join(homedir(), ".logic", "credentials.json"), "utf8");
        const parsed = JSON.parse(raw);
        return parsed.api_key || parsed.access_token || null;
    }
    catch {
        return null;
    }
}
async function forwardJsonRpc(line) {
    const trimmed = line.trim();
    if (!trimmed)
        return;
    let msgId = null;
    try {
        const parsed = JSON.parse(trimmed);
        msgId = parsed.id ?? null;
    }
    catch {
        process.stderr.write("[logic-mcp] Received invalid JSON on stdin\n");
        return;
    }
    const token = resolveToken();
    if (!token) {
        if (msgId !== null) {
            process.stdout.write(`${JSON.stringify({
                jsonrpc: "2.0",
                id: msgId,
                error: {
                    code: -32001,
                    message: "Missing LOGIC_API_KEY or ~/.logic/credentials.json. Run `logic login` or create a key at /console.",
                },
            })}\n`);
        }
        return;
    }
    try {
        const res = await fetch(resolveEndpoint(), {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                Accept: "application/json, text/event-stream",
                Authorization: `Bearer ${token}`,
            },
            body: trimmed,
        });
        const contentType = res.headers.get("content-type") || "";
        if (!res.ok) {
            const errText = await res.text();
            if (msgId !== null) {
                process.stdout.write(`${JSON.stringify({
                    jsonrpc: "2.0",
                    id: msgId,
                    error: { code: -32000, message: `HTTP ${res.status}: ${errText.slice(0, 400)}` },
                })}\n`);
            }
            return;
        }
        if (contentType.includes("text/event-stream")) {
            const bodyText = await res.text();
            for (const chunk of bodyText.split(/\r?\n\r?\n/)) {
                const dataLines = chunk
                    .split(/\r?\n/)
                    .filter((l) => l.startsWith("data:"))
                    .map((l) => l.slice(5).trim())
                    .join("\n");
                if (dataLines)
                    process.stdout.write(`${dataLines}\n`);
            }
            return;
        }
        const jsonText = (await res.text()).trim();
        if (jsonText)
            process.stdout.write(`${jsonText}\n`);
    }
    catch (err) {
        process.stderr.write(`[logic-mcp] Transport error: ${err instanceof Error ? err.message : String(err)}\n`);
        if (msgId !== null) {
            process.stdout.write(`${JSON.stringify({
                jsonrpc: "2.0",
                id: msgId,
                error: { code: -32603, message: "Upstream Logic MCP request failed." },
            })}\n`);
        }
    }
}
const rl = createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on("line", (line) => {
    void forwardJsonRpc(line);
});
rl.on("close", () => {
    process.exit(0);
});
