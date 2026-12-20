#!/usr/bin/env node
import { createInterface } from "node:readline";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { clearCredentials, loginViaOAuthPkce, resolveBearerToken, saveCredentials, SITE_BASE } from "../auth.js";
function readCliVersion() {
    try {
        const here = dirname(fileURLToPath(import.meta.url));
        for (const rel of ["../../package.json", "../package.json"]) {
            const candidate = join(here, rel);
            if (existsSync(candidate)) {
                const parsed = JSON.parse(readFileSync(candidate, "utf8"));
                if (parsed.version)
                    return parsed.version;
            }
        }
    }
    catch {
        /* ignore */
    }
    return "1.0.0";
}
import { createInitialSession, runSlashCommand } from "../commands.js";
import { discoverSkills } from "../skills.js";
import { playCliAuthorizationAnimation, playCliLoginAnimation, playFirstRunAnimation, playMcpConnectAnimation, } from "../startup-animation.js";
async function askLogic(prompt, state, pipedContext = "") {
    const token = resolveBearerToken();
    if (!token) {
        throw new Error("Not signed in. Run `logic login` or set LOGIC_API_KEY=lsi_live_...");
    }
    const fullUserContent = pipedContext ? `${prompt}\n\n---\nStdin Context:\n${pipedContext.slice(0, 30_000)}` : prompt;
    state.turns.push({ role: "user", content: fullUserContent });
    const systemParts = [
        "You are Logic Super Intelligence CLI running inside the developer's terminal.",
        `Reasoning effort: ${state.effort}. Thinking enabled: ${state.thinking}.`,
        state.planMode ? "PLAN MODE IS ACTIVE: provide analysis and concrete steps only; do not propose destructive edits." : "",
        state.activeSkillPrompt ? `ACTIVE SKILL INSTRUCTIONS:\n${state.activeSkillPrompt}` : "",
    ].filter(Boolean);
    const res = await fetch(`${SITE_BASE}/api/v1/messages`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
        },
        body: JSON.stringify({
            model: state.model,
            system: systemParts.join("\n\n"),
            messages: state.turns,
            max_tokens: 4096,
            stream: false,
        }),
    });
    const json = (await res.json().catch(() => null));
    if (!res.ok) {
        state.turns.pop();
        throw new Error(json?.error?.message || `HTTP ${res.status} from ${SITE_BASE}/api/v1/messages`);
    }
    const text = json?.content?.map((c) => c.text).join("") || "";
    state.turns.push({ role: "assistant", content: text });
    state.lastReply = text;
    return text;
}
async function main() {
    const args = process.argv.slice(2);
    const sub = args[0];
    if (sub === "--version" || sub === "-v") {
        console.log(`@logic-intelligence/cli ${readCliVersion()}`);
        return;
    }
    if (sub === "--help" || sub === "-h") {
        console.log([
            `Logic CLI (\`logic\`) v${readCliVersion()} — Logic Intelligence Technologies`,
            "",
            "Usage:",
            "  logic                     Start interactive terminal session",
            "  logic -p \"<prompt>\"       One-shot headless prompt (also reads stdin pipe)",
            "  logic login [--api-key k] Sign in via OAuth 2.1 PKCE (code paste, --loopback, or --switch-account)",
            "  logic logout              Clear local ~/.logic/credentials.json",
            "  logic mcp serve           Start zero-stdout local stdio MCP bridge",
            "  logic skills list         List discovered SKILL.md extensions",
            "  logic --version           Print installed CLI version",
        ].join("\n"));
        return;
    }
    if (sub === "login") {
        if (args.includes("--help") || args.includes("-h")) {
            console.log([
                "Usage: logic login [options]",
                "",
                "Options:",
                "  --api-key <key>    Save a Developer Console key (lsi_live_...)",
                "  --loopback         Start a local loopback HTTP listener for OAuth callback",
                "  --no-browser       Print URL cleanly without opening system browser",
                "  --switch-account   Prompt account selection cleanly",
            ].join("\n"));
            return;
        }
        const keyIdx = args.indexOf("--api-key");
        if (keyIdx !== -1 && args[keyIdx + 1]) {
            saveCredentials({
                auth_kind: "api_key",
                access_token: args[keyIdx + 1],
                api_key: args[keyIdx + 1],
                updated_at: new Date().toISOString(),
            });
            console.log("Saved API key securely to ~/.logic/credentials.json (0600).");
            return;
        }
        const useLoopback = args.includes("--loopback") && !args.includes("--manual") && !args.includes("--no-browser");
        await playCliLoginAnimation(useLoopback ? "loopback" : "manual");
        const res = await loginViaOAuthPkce({
            loopback: useLoopback,
            noBrowser: args.includes("--no-browser"),
            switchAccount: args.includes("--switch-account") || args.includes("--force"),
        });
        if (!res.ok) {
            console.error(`Login failed: ${res.error}`);
            process.exit(1);
        }
        await playCliAuthorizationAnimation(res.expiresAt);
        console.log("Successfully authenticated with Logic Super Intelligence.");
        return;
    }
    if (sub === "logout") {
        console.log(clearCredentials() ? "Signed out cleanly." : "No credentials stored.");
        return;
    }
    if (sub === "skills" && args[1] === "list") {
        const skills = discoverSkills();
        for (const s of skills) {
            console.log(`- ${s.slug}: ${s.description}`);
        }
        return;
    }
    if (sub === "mcp" && args[1] === "serve") {
        await playMcpConnectAnimation(`${SITE_BASE}/api/mcp`);
        console.error(`Starting stdio MCP bridge (${SITE_BASE}/api/mcp)...`);
        const { createInterface: rlCreate } = await import("node:readline");
        const rl = rlCreate({ input: process.stdin, crlfDelay: Infinity });
        rl.on("line", async (line) => {
            const trimmed = line.trim();
            if (!trimmed)
                return;
            let msgId = null;
            try {
                msgId = JSON.parse(trimmed).id ?? null;
            }
            catch {
                process.stderr.write("[logic mcp serve] Received invalid JSON on stdin\n");
                return;
            }
            const token = resolveBearerToken();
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
                const res = await fetch(`${SITE_BASE}/api/mcp`, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                        Accept: "application/json, text/event-stream",
                        Authorization: `Bearer ${token}`,
                    },
                    body: trimmed,
                });
                const raw = await res.text();
                const ctype = res.headers.get("content-type") ?? "";
                if (!res.ok) {
                    if (msgId !== null) {
                        let errMsg = `MCP HTTP ${res.status}`;
                        try {
                            const parsed = JSON.parse(raw);
                            if (parsed.error?.message)
                                errMsg = parsed.error.message;
                        }
                        catch {
                            /* non-JSON upstream error (e.g. HTML gateway page) stays out of stdout */
                        }
                        process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id: msgId, error: { code: -32603, message: errMsg } })}\n`);
                    }
                    return;
                }
                if (ctype.includes("text/event-stream")) {
                    for (const sseLine of raw.split(/\r?\n/)) {
                        if (sseLine.startsWith("data:")) {
                            const payload = sseLine.slice(5).trim();
                            if (payload && payload !== "[DONE]") {
                                process.stdout.write(`${payload}\n`);
                            }
                        }
                    }
                    return;
                }
                const trimmedOut = raw.trim();
                if (trimmedOut.startsWith("{") || trimmedOut.startsWith("[")) {
                    process.stdout.write(`${trimmedOut}\n`);
                }
                else if (msgId !== null) {
                    process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id: msgId, error: { code: -32603, message: "Unexpected non-JSON MCP response." } })}\n`);
                }
            }
            catch (e) {
                const msg = e instanceof Error ? e.message : String(e);
                process.stderr.write(`[logic mcp serve] error: ${msg}\n`);
                if (msgId !== null) {
                    process.stdout.write(`${JSON.stringify({ jsonrpc: "2.0", id: msgId, error: { code: -32603, message: msg } })}\n`);
                }
            }
        });
        rl.on("close", () => process.exit(0));
        return;
    }
    const state = createInitialSession();
    const modelFlagIdx = args.indexOf("--model");
    if (modelFlagIdx !== -1 && args[modelFlagIdx + 1]) {
        const val = args[modelFlagIdx + 1];
        const legacy = { "logic-opus-0.1": "logic-swift-1.0", "logic-cadence-0.1": "logic-core-1.0", "logic-symphony-0.1": "logic-apex-1.0" };
        const next = legacy[val] ?? val;
        if (/^logic-(swift|core|prism|forge|apex)-1\.0$/.test(next)) {
            state.model = next;
        }
    }
    // Headless one-shot (-p / --print) or positional prompt
    const pIdx = args.indexOf("-p");
    if (pIdx !== -1 || (sub && !sub.startsWith("-"))) {
        const promptText = pIdx !== -1 ? args.slice(pIdx + 1).join(" ") : args.join(" ");
        let piped = "";
        if (!process.stdin.isTTY && existsSync("/dev/stdin")) {
            try {
                piped = readFileSync(0, "utf8");
            }
            catch {
                piped = "";
            }
        }
        const answer = await askLogic(promptText, state, piped);
        console.log(answer);
        return;
    }
    // Interactive REPL
    await playFirstRunAnimation(args.includes("--intro"));
    console.log(`Logic Super Intelligence CLI (${state.model}) — type /help for commands or Ctrl+C to exit.`);
    const rl = createInterface({ input: process.stdin, output: process.stdout, prompt: "logic> " });
    rl.prompt();
    rl.on("line", async (line) => {
        const trimmed = line.trim();
        if (!trimmed) {
            rl.prompt();
            return;
        }
        try {
            if (trimmed.startsWith("/")) {
                const res = await runSlashCommand(trimmed, state);
                if (res.handled) {
                    console.log(res.output);
                    if (res.exit) {
                        rl.close();
                        return;
                    }
                    if (res.runPrompt) {
                        const loops = Math.min(3, Math.max(1, res.repeatCount ?? 1));
                        for (let i = 0; i < loops; i++) {
                            const reply = await askLogic(res.runPrompt, state);
                            console.log(`\n${reply}\n`);
                        }
                    }
                }
            }
            else {
                const reply = await askLogic(trimmed, state);
                console.log(`\n${reply}\n`);
            }
        }
        catch (err) {
            console.error(`Error: ${err instanceof Error ? err.message : String(err)}`);
        }
        rl.prompt();
    });
}
void main().catch((err) => {
    console.error(err instanceof Error ? err.message : String(err));
    process.exit(1);
});
