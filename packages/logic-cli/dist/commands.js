import { execSync, execFileSync, execFile } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { clearCredentials, loadCredentials, loginViaOAuthPkce, logicDir, resolveBearerToken, SITE_BASE } from "./auth.js";
import { evaluateCommandPermission } from "./permissions.js";
import { discoverSkills, loadSkillBody } from "./skills.js";
export const SLASH_COMMAND_LIST = [
    "/help",
    "/clear",
    "/compact",
    "/context",
    "/copy",
    "/rename",
    "/title",
    "/fork",
    "/rewind",
    "/exit",
    "/quit",
    "/model",
    "/thinking",
    "/effort",
    "/plan",
    "/mcp",
    "/skills",
    "/plugins",
    "/hooks",
    "/agents",
    "/permissions",
    "/configure",
    "/keybindings",
    "/statusline",
    "/code-search",
    "/diff",
    "/review",
    "/security",
    "/task",
    "/loop",
    "/projects",
    "/open",
    "/login",
    "/logout",
    "/usage",
    "/credits",
    "/changelog",
    "/feedback",
    "/share",
];
export function createInitialSession() {
    return {
        title: "Logic CLI Session",
        model: "logic-swift-1.0",
        effort: "medium",
        thinking: true,
        planMode: false,
        harnessMode: "default",
        turns: [],
        checkpoints: [],
        lastReply: "",
        activeSkillPrompt: null,
        statuslineCustom: null,
    };
}
export async function runSlashCommand(rawLine, state, cwd = process.cwd()) {
    const line = rawLine.trim();
    if (!line.startsWith("/"))
        return { handled: false };
    const spaceIdx = line.indexOf(" ");
    const cmd = (spaceIdx === -1 ? line : line.slice(0, spaceIdx)).toLowerCase();
    const arg = spaceIdx === -1 ? "" : line.slice(spaceIdx + 1).trim();
    switch (cmd) {
        case "/help":
            return {
                handled: true,
                output: [
                    "Logic Super Intelligence CLI Commands:",
                    `  Session:    /clear, /compact, /context, /copy, /rename <name>, /title <name>, /fork, /rewind, /exit, /quit`,
                    `  Reasoning:  /model <swift|core|prism|forge|apex>, /thinking <on|off>, /effort <low|medium|high>, /plan`,
                    `  Ecosystem:  /mcp, /skills [load <slug>], /plugins, /hooks, /agents, /permissions [default|plan|strict]`,
                    `  Config:     /configure, /keybindings, /statusline <label>`,
                    `  Code & Dev: /code-search <pattern>, /diff, /review, /security, /task <desc>, /loop <n> <prompt>, /projects, /open <target>`,
                    `  Account:    /login, /logout, /usage, /credits, /changelog, /feedback <msg>, /share`,
                ].join("\n"),
            };
        case "/clear":
            state.checkpoints.push([...state.turns]);
            state.turns = [];
            state.activeSkillPrompt = null;
            return { handled: true, output: "Conversation cleared (checkpoint saved for /rewind)." };
        case "/compact": {
            if (state.turns.length <= 4) {
                return { handled: true, output: `Context is already compact (${state.turns.length} turns).` };
            }
            state.checkpoints.push([...state.turns]);
            const kept = state.turns.slice(-4);
            const compactedCount = state.turns.length - 4;
            state.turns = [
                { role: "assistant", content: `[Compacted ${compactedCount} earlier messages into working memory]` },
                ...kept,
            ];
            return { handled: true, output: `Compacted ${compactedCount} earlier turns. Kept latest 4 turns.` };
        }
        case "/context": {
            const chars = state.turns.reduce((a, t) => a + t.content.length, 0);
            return {
                handled: true,
                output: `Session "${state.title}" | Model: ${state.model} | Turns: ${state.turns.length} | Approx tokens: ~${Math.ceil(chars / 4)}`,
            };
        }
        case "/copy": {
            if (!state.lastReply)
                return { handled: true, output: "No assistant reply yet to copy." };
            try {
                if (process.platform === "darwin")
                    execSync("pbcopy", { input: state.lastReply });
                return { handled: true, output: `Copied latest reply (${state.lastReply.length} chars) to clipboard.` };
            }
            catch {
                return { handled: true, output: state.lastReply };
            }
        }
        case "/rename":
        case "/title":
            if (!arg)
                return { handled: true, output: `Current title: ${state.title}. Usage: ${cmd} <new title>` };
            state.title = arg.slice(0, 120);
            return { handled: true, output: `Renamed session to "${state.title}".` };
        case "/fork": {
            const forkDir = join(logicDir(), "forks");
            if (!existsSync(forkDir))
                mkdirSync(forkDir, { recursive: true });
            const file = join(forkDir, `${Date.now()}.json`);
            writeFileSync(file, JSON.stringify(state, null, 2), "utf8");
            return { handled: true, output: `Forked current conversation snapshot to ${file}.` };
        }
        case "/rewind": {
            const prev = state.checkpoints.pop();
            if (!prev) {
                if (state.turns.length >= 2) {
                    state.turns = state.turns.slice(0, -2);
                    return { handled: true, output: "Rewound the last user/assistant exchange." };
                }
                return { handled: true, output: "No earlier checkpoint to rewind to." };
            }
            state.turns = prev;
            return { handled: true, output: `Restored previous checkpoint (${state.turns.length} turns).` };
        }
        case "/exit":
        case "/quit":
            return { handled: true, exit: true, output: "Goodbye from Logic Super Intelligence CLI." };
        case "/model": {
            const v = arg.toLowerCase();
            if (!v)
                return { handled: true, output: `Active model: ${state.model}. Options: swift, core, prism, forge, apex.` };
            const pick = ["swift", "core", "prism", "forge", "apex"].find((m) => v.includes(m))
                ?? (v.includes("opus") ? "swift" : v.includes("cadence") ? "core" : v.includes("symphony") ? "apex" : null);
            if (pick)
                state.model = `logic-${pick}-1.0`;
            else
                return { handled: true, output: `Unknown model "${arg}". Choose swift, core, prism, forge or apex.` };
            return { handled: true, output: `Switched model to ${state.model}.` };
        }
        case "/thinking":
            state.thinking = arg ? arg.toLowerCase() !== "off" : !state.thinking;
            return { handled: true, output: `Extended reasoning mode: ${state.thinking ? "ON" : "OFF"}.` };
        case "/effort": {
            const e = arg.toLowerCase();
            if (e === "low" || e === "medium" || e === "high") {
                state.effort = e;
                return { handled: true, output: `Reasoning effort set to ${state.effort}.` };
            }
            return { handled: true, output: `Current effort: ${state.effort}. Usage: /effort <low|medium|high>` };
        }
        case "/plan":
            state.planMode = !state.planMode;
            state.harnessMode = state.planMode ? "plan" : "default";
            return { handled: true, output: `Plan mode: ${state.planMode ? "ENABLED (read-only analysis)" : "DISABLED"}.` };
        case "/mcp":
            return {
                handled: true,
                output: [
                    `Universal MCP Endpoint: ${SITE_BASE}/api/mcp`,
                    `Local Stdio Command:    logic mcp serve (or npx -y ${SITE_BASE}/downloads/logic-mcp.tgz)`,
                    `Registered Tools:       logic_ask, logic_web_research, logic_search_lit, logic_analyze_document, logic_list_models, logic_memory_read, logic_memory_save`,
                    `Docs:                   ${SITE_BASE}/docs/mcp`,
                ].join("\n"),
            };
        case "/skills": {
            const skills = discoverSkills(cwd);
            if (arg.startsWith("load ")) {
                const slug = arg.slice(5).trim();
                const found = skills.find((s) => s.slug === slug || s.name.toLowerCase() === slug.toLowerCase());
                if (!found)
                    return { handled: true, output: `Skill "${slug}" not found.` };
                state.activeSkillPrompt = loadSkillBody(found.path);
                return { handled: true, output: `Loaded full SKILL.md for "${found.name}" (${state.activeSkillPrompt.length} chars).` };
            }
            return {
                handled: true,
                output: [
                    `Discovered ${skills.length} skills (Progressive Disclosure — summaries only):`,
                    ...skills.map((s) => `  - ${s.slug}: ${s.description}`),
                    `Run \`/skills load <slug>\` to activate one.`,
                ].join("\n"),
            };
        }
        case "/plugins":
            return {
                handled: true,
                output: `Connector integrations (GitHub, Google Drive, Slack, Jira, Notion, Figma) are in Beta. Request early access at ${SITE_BASE}/settings/connectors`,
            };
        case "/hooks":
            return {
                handled: true,
                output: `Configured permission hooks: fail-closed deny rules (~/.ssh, .env*, rm -rf /) + 3-attempt bounded verifier active.`,
            };
        case "/agents":
            return {
                handled: true,
                output: `Active subagent roles available via prompt routing: Architect, Security Reviewer, RAG Evaluator, UI Accessibility Auditor.`,
            };
        case "/permissions": {
            if (arg === "default" || arg === "plan" || arg === "strict") {
                state.harnessMode = arg;
                state.planMode = arg === "plan";
                return { handled: true, output: `Harness mode updated to ${arg}.` };
            }
            if (arg.startsWith("test ")) {
                const res = evaluateCommandPermission(arg.slice(5), state.harnessMode);
                return { handled: true, output: `Decision: ${res.decision.toUpperCase()} — ${res.reason}` };
            }
            return {
                handled: true,
                output: `Harness mode: ${state.harnessMode}. Usage: /permissions <default|plan|strict> or /permissions test <cmd>`,
            };
        }
        case "/configure": {
            const cfgFile = join(logicDir(), "config.json");
            const current = existsSync(cfgFile) ? readFileSync(cfgFile, "utf8") : "{}";
            return { handled: true, output: `Config file: ${cfgFile}\n${current}` };
        }
        case "/keybindings":
            return {
                handled: true,
                output: `Keybindings: Enter = Send | Ctrl+C = Interrupt/Exit | /help = Commands | Up/Down = History`,
            };
        case "/statusline":
            if (arg)
                state.statuslineCustom = arg.slice(0, 60);
            return {
                handled: true,
                output: `Statusline: [${state.model} | effort:${state.effort} | harness:${state.harnessMode}${state.statuslineCustom ? ` | ${state.statuslineCustom}` : ""}]`,
            };
        case "/code-search": {
            if (!arg)
                return { handled: true, output: "Usage: /code-search <pattern>" };
            try {
                const out = execFileSync("rg", ["-n", "--max-count", "20", arg, "."], { cwd, encoding: "utf8" });
                return { handled: true, output: out.trim() || "No matches found." };
            }
            catch {
                return { handled: true, output: "No matches found (or `rg` unavailable)." };
            }
        }
        case "/diff": {
            try {
                const diff = execSync("git status --short && git diff --stat", { cwd, encoding: "utf8" });
                return { handled: true, output: diff.trim() || "Working tree clean." };
            }
            catch {
                return { handled: true, output: "Not inside a git repository." };
            }
        }
        case "/review":
            return {
                handled: true,
                output: "Running code quality review prompt against current repository diff...",
                runPrompt: "Review the current git changes for correctness, edge cases, duplication, and maintainability.",
            };
        case "/security":
            return {
                handled: true,
                output: "Running security review prompt...",
                runPrompt: "Perform a strict OWASP + Supabase RLS + secret-handling security review of this workspace or snippet.",
            };
        case "/task":
            if (!arg)
                return { handled: true, output: "Usage: /task <task description>" };
            return {
                handled: true,
                output: `Executing task step-by-step under harness (${state.harnessMode})...`,
                runPrompt: `Plan and break down this task into safe verifiable steps: ${arg}`,
            };
        case "/loop": {
            const m = /^(\d+)\s+([\s\S]+)$/.exec(arg);
            if (!m)
                return { handled: true, output: "Usage: /loop <1..3> <prompt>" };
            const count = Math.min(3, Math.max(1, Number(m[1])));
            return {
                handled: true,
                output: `Bounded loop capped at ${count} iterations (max 3). Executing...`,
                runPrompt: m[2],
                repeatCount: count,
            };
        }
        case "/projects":
            return { handled: true, output: `Active workspace directory: ${cwd}` };
        case "/open": {
            const target = arg === "console" ? `${SITE_BASE}/console` : arg === "docs" ? `${SITE_BASE}/docs` : arg || `${SITE_BASE}/logic`;
            if (process.platform === "darwin")
                execFile("open", [target], () => { });
            return { handled: true, output: `Opened ${target}` };
        }
        case "/login": {
            const res = await loginViaOAuthPkce({
                switchAccount: arg.includes("switch") || arg.includes("force"),
                loopback: arg.includes("loopback"),
                noBrowser: arg.includes("no-browser"),
            });
            return {
                handled: true,
                output: res.ok
                    ? `Authenticated via OAuth 2.1 PKCE. Saved securely to ~/.logic/credentials.json`
                    : `OAuth login failed: ${res.error}`,
            };
        }
        case "/logout": {
            const removed = clearCredentials();
            return { handled: true, output: removed ? "Cleared saved credentials (~/.logic/credentials.json)." : "No saved credentials found." };
        }
        case "/usage":
        case "/credits": {
            const token = resolveBearerToken();
            if (!token)
                return { handled: true, output: "Not signed in. Run `/login` or export LOGIC_API_KEY." };
            try {
                const res = await fetch(`${SITE_BASE}/api/v1/models`, {
                    headers: { Authorization: `Bearer ${token}` },
                });
                const creds = loadCredentials();
                return {
                    handled: true,
                    output: `Auth: ${creds?.auth_kind || "env LOGIC_API_KEY"} | Endpoint status: HTTP ${res.status} | Inspect detailed quota at ${SITE_BASE}/console`,
                };
            }
            catch {
                return { handled: true, output: `Inspect full quota & logs at ${SITE_BASE}/console` };
            }
        }
        case "/changelog":
            return {
                handled: true,
                output: "v1.0.0 — Logic Super Intelligence CLI, Universal MCP Streamable HTTP + OAuth 2.1, Progressive SKILL.md loader, /api/v1 SDK parity.",
            };
        case "/feedback":
            return {
                handled: true,
                output: arg
                    ? `Thank you for the feedback ("${arg}"). Submit tickets directly at ${SITE_BASE}/support`
                    : `Send feedback or support requests at ${SITE_BASE}/support`,
            };
        case "/share":
            return {
                handled: true,
                output: `Use the web workspace at ${SITE_BASE}/logic or export this session with \`/fork\`.`,
            };
        default:
            return { handled: true, output: `Unknown command "${cmd}". Type /help for all commands.` };
    }
}
