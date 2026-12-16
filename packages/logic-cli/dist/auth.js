import { createHash, randomBytes } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { join } from "node:path";
import { execFile } from "node:child_process";
export const SITE_BASE = (process.env.LOGIC_BASE_URL || "https://www.logicintelligencetechnologies.in").replace(/\/+$/, "");
export function logicDir() {
    const dir = join(homedir(), ".logic");
    if (!existsSync(dir))
        mkdirSync(dir, { recursive: true, mode: 0o700 });
    return dir;
}
export function credentialsPath() {
    return join(logicDir(), "credentials.json");
}
export function saveCredentials(creds) {
    const file = credentialsPath();
    writeFileSync(file, `${JSON.stringify(creds, null, 2)}\n`, { encoding: "utf8", mode: 0o600 });
    try {
        chmodSync(file, 0o600);
    }
    catch {
        /* Windows/non-POSIX fallback */
    }
}
export function loadCredentials() {
    try {
        const raw = readFileSync(credentialsPath(), "utf8");
        return JSON.parse(raw);
    }
    catch {
        return null;
    }
}
export function clearCredentials() {
    const file = credentialsPath();
    if (!existsSync(file))
        return false;
    unlinkSync(file);
    return true;
}
export function resolveBearerToken() {
    if (process.env.LOGIC_API_KEY?.trim())
        return process.env.LOGIC_API_KEY.trim();
    if (process.env.LOGIC_OAUTH_TOKEN?.trim())
        return process.env.LOGIC_OAUTH_TOKEN.trim();
    const stored = loadCredentials();
    return stored?.api_key || stored?.access_token || null;
}
function openBrowser(url) {
    const platform = process.platform;
    if (platform === "darwin")
        execFile("open", [url], () => { });
    else if (platform === "win32")
        execFile("cmd", ["/c", "start", "", url], () => { });
    else
        execFile("xdg-open", [url], () => { });
}
async function exchangeAuthCode({ code, redirectUri, clientId, verifier, }) {
    const tokRes = await fetch(`${SITE_BASE}/api/oauth/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            grant_type: "authorization_code",
            code: code.trim(),
            redirect_uri: redirectUri,
            client_id: clientId,
            code_verifier: verifier,
        }),
    });
    const tok = (await tokRes.json());
    if (!tokRes.ok || !tok.access_token) {
        return { ok: false, error: tok.error_description || tok.error || "Token exchange failed" };
    }
    const expiresAt = new Date(Date.now() + (tok.expires_in ?? 3600) * 1000).toISOString();
    saveCredentials({
        auth_kind: "oauth",
        access_token: tok.access_token,
        refresh_token: tok.refresh_token,
        expires_at: expiresAt,
        updated_at: new Date().toISOString(),
    });
    return { ok: true, expiresAt };
}
export async function loginViaOAuthPkce(opts = {}) {
    const state = randomBytes(16).toString("base64url");
    const verifier = randomBytes(32).toString("base64url");
    const challenge = createHash("sha256").update(verifier, "ascii").digest("base64url");
    const useCopyPasteFlow = !opts.loopback;
    if (useCopyPasteFlow) {
        const oobRedirect = "urn:ietf:wg:oauth:2.0:oob";
        try {
            const regRes = await fetch(`${SITE_BASE}/api/oauth/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    client_name: "Logic CLI",
                    redirect_uris: [oobRedirect],
                }),
            });
            const reg = (await regRes.json());
            if (!regRes.ok || !reg.client_id) {
                return { ok: false, error: reg.error || "Could not register OAuth client" };
            }
            const authUrl = new URL(`${SITE_BASE}/oauth/authorize`);
            authUrl.searchParams.set("client_id", reg.client_id);
            authUrl.searchParams.set("redirect_uri", oobRedirect);
            authUrl.searchParams.set("code_challenge", challenge);
            authUrl.searchParams.set("code_challenge_method", "S256");
            authUrl.searchParams.set("state", state);
            authUrl.searchParams.set("display", "code");
            if (opts.switchAccount)
                authUrl.searchParams.set("switch_account", "1");
            authUrl.searchParams.set("scope", "mcp:read mcp:ask messages files mcp:memory:read mcp:memory:write");
            console.log(`Opening browser for Logic OAuth 2.1 authorization:\n${authUrl.toString()}\n`);
            if (!opts.noBrowser)
                openBrowser(authUrl.toString());
            const { createInterface } = await import("node:readline/promises");
            const rl = createInterface({ input: process.stdin, output: process.stdout });
            try {
                const pasted = (await rl.question("Paste the authorization code from your browser: ")).trim();
                if (!pasted)
                    return { ok: false, error: "No authorization code provided." };
                return await exchangeAuthCode({
                    code: pasted,
                    redirectUri: oobRedirect,
                    clientId: reg.client_id,
                    verifier,
                });
            }
            finally {
                rl.close();
            }
        }
        catch (err) {
            return { ok: false, error: err instanceof Error ? err.message : "OAuth error" };
        }
    }
    return new Promise((resolvePromise) => {
        let settled = false;
        const server = createServer(async (req, res) => {
            if (!req.url?.startsWith("/callback")) {
                res.statusCode = 404;
                res.end("Not found");
                return;
            }
            const reqUrl = new URL(req.url, "http://127.0.0.1");
            const errParam = reqUrl.searchParams.get("error");
            const code = reqUrl.searchParams.get("code");
            const returnedState = reqUrl.searchParams.get("state");
            if (errParam || !code || returnedState !== state) {
                res.statusCode = 400;
                res.setHeader("Content-Type", "text/html");
                res.end("<h1>Authorization cancelled</h1><p>Return to your terminal.</p>");
                if (!settled) {
                    settled = true;
                    server.close();
                    resolvePromise({ ok: false, error: errParam || "State mismatch or missing code." });
                }
                return;
            }
            try {
                const addr = server.address();
                const port = typeof addr === "object" && addr ? addr.port : 0;
                const redirectUri = `http://127.0.0.1:${port}/callback`;
                const regRes = await fetch(`${SITE_BASE}/api/oauth/register`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        client_name: "Logic CLI",
                        redirect_uris: [redirectUri],
                    }),
                });
                const reg = (await regRes.json());
                const exchanged = await exchangeAuthCode({
                    code,
                    redirectUri,
                    clientId: clientIdHolder.id || reg.client_id || "",
                    verifier,
                });
                if (!exchanged.ok) {
                    res.statusCode = 400;
                    res.end(`<h1>Token exchange failed</h1><p>${exchanged.error}</p>`);
                    if (!settled) {
                        settled = true;
                        server.close();
                        resolvePromise(exchanged);
                    }
                    return;
                }
                res.statusCode = 200;
                res.setHeader("Content-Type", "text/html");
                res.end("<h1>Signed in to Logic Super Intelligence CLI</h1><p>You can close this browser tab.</p>");
                if (!settled) {
                    settled = true;
                    server.close();
                    resolvePromise(exchanged);
                }
            }
            catch (e) {
                if (!settled) {
                    settled = true;
                    server.close();
                    resolvePromise({ ok: false, error: e instanceof Error ? e.message : "OAuth error" });
                }
            }
        });
        const clientIdHolder = { id: "" };
        server.listen(0, "127.0.0.1", async () => {
            const addr = server.address();
            const port = typeof addr === "object" && addr ? addr.port : 0;
            const redirectUri = `http://127.0.0.1:${port}/callback`;
            try {
                const regRes = await fetch(`${SITE_BASE}/api/oauth/register`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        client_name: "Logic CLI",
                        redirect_uris: [redirectUri],
                    }),
                });
                const reg = (await regRes.json());
                if (!regRes.ok || !reg.client_id) {
                    if (!settled) {
                        settled = true;
                        server.close();
                        resolvePromise({ ok: false, error: reg.error || "Could not register OAuth client" });
                    }
                    return;
                }
                clientIdHolder.id = reg.client_id;
                const authUrl = new URL(`${SITE_BASE}/oauth/authorize`);
                authUrl.searchParams.set("client_id", reg.client_id);
                authUrl.searchParams.set("redirect_uri", redirectUri);
                authUrl.searchParams.set("code_challenge", challenge);
                authUrl.searchParams.set("code_challenge_method", "S256");
                authUrl.searchParams.set("state", state);
                if (opts.switchAccount)
                    authUrl.searchParams.set("switch_account", "1");
                authUrl.searchParams.set("scope", "mcp:read mcp:ask messages files mcp:memory:read mcp:memory:write");
                console.log(`Opening browser for Logic OAuth 2.1 authorization:\n${authUrl.toString()}\n`);
                openBrowser(authUrl.toString());
            }
            catch (err) {
                if (!settled) {
                    settled = true;
                    server.close();
                    resolvePromise({ ok: false, error: err instanceof Error ? err.message : "Network error" });
                }
            }
        });
        setTimeout(() => {
            if (!settled) {
                settled = true;
                server.close();
                resolvePromise({ ok: false, error: "OAuth sign-in timed out after 3 minutes." });
            }
        }, 180_000).unref();
    });
}
