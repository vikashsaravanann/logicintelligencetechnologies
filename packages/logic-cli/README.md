# Logic Super Intelligence CLI (`logic`)

Official terminal agent, OAuth 2.1 PKCE authenticator, Progressive `SKILL.md` loader, and pure-stdio MCP bridge by **Logic Intelligence Technologies**.

## Install (Zero-E404 Self-Hosted Tarball)

```bash
curl -fsSL https://www.logicintelligencetechnologies.in/install.sh | bash
```

Or install globally from the self-hosted tarball:

```bash
npm install -g https://www.logicintelligencetechnologies.in/downloads/logic-cli.tgz && logic login
```

Or run on demand with `npx`:

```bash
npx -y https://www.logicintelligencetechnologies.in/downloads/logic-cli.tgz login
```

## Quick Commands

- `logic login` — Authenticate with Google / GitHub OAuth 2.1 PKCE (or `--api-key lsi_live_...`)
- `logic` — Interactive terminal workspace with `Logic Swift 1.0`, `Logic Core 1.0`, `Logic Prism 1.0`, `Logic Forge 1.0` and `Logic Apex 1.0`
- `logic -p "..."` — One-shot CI/headless prompt
- `logic mcp serve` — Zero-stdout local `stdio` MCP bridge to `https://www.logicintelligencetechnologies.in/api/mcp`
