# Logic Intelligence Technologies

**AI software engineering, Logic Super Intelligence (`Logic SI`), Universal MCP Server, terminal CLI, and full-stack web, desktop, and mobile workspaces.**

[![CI](https://github.com/vikashsaravanann/logicintelligencetechnologies/actions/workflows/ci.yml/badge.svg)](https://github.com/vikashsaravanann/logicintelligencetechnologies/actions/workflows/ci.yml)
[![Security Audit](https://github.com/vikashsaravanann/logicintelligencetechnologies/actions/workflows/security.yml/badge.svg)](https://github.com/vikashsaravanann/logicintelligencetechnologies/actions/workflows/security.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-0A0A0C.svg)](LICENSE)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-1565C0.svg)](tsconfig.json)
[![Next.js](https://img.shields.io/badge/Next.js-16-0A0A0C.svg)](package.json)

[Website](https://www.logicintelligencetechnologies.in) · [Logic SI (`/logic`)](https://www.logicintelligencetechnologies.in/logic) · [Developer Docs](https://www.logicintelligencetechnologies.in/docs) · [MCP Guide](https://www.logicintelligencetechnologies.in/docs/mcp) · [Downloads](https://www.logicintelligencetechnologies.in/downloads)

---

## Visual Preview

| Company Platform | Logic Super Intelligence (`/logic`) |
| :---: | :---: |
| ![Logic Intelligence Technologies Website](public/og/home.jpg) | ![Logic Super Intelligence Workspace](public/og/logic.jpg) |

---

## Architecture Overview

1. **Web Platform & Logic Super Intelligence (`/logic`):**
   - Built with **Next.js 16 (App Router)**, **React 19**, **TypeScript 5 (strict mode)**, **Tailwind CSS v4**, and **Framer Motion**.
   - Features the **5-model lineup** — **`Logic Swift 1.0`**, **`Logic Core 1.0`**, **`Logic Prism 1.0`**, **`Logic Forge 1.0`** and **`Logic Apex 1.0`** — with live web research, PDF/image visual reading, interactive Canvas & Guided Learning modes, **Projects + Knowledge Files + Cross-Chat Project Memory**, Web Push & bi-directional swipe notifications, and 25 end-to-end Settings modules.
   - Product family built and operated by **Logic Intelligence Technologies**: **`Logic Voice`**, **`Groundline`**, **`Campus Drivers`**, and **`Health Care`**.
2. **Universal MCP Server (`/api/mcp` & `/.well-known/*`):**
   - Stateless Streamable HTTP Model Context Protocol server with **OAuth 2.1 PKCE** dynamic client registration (`/.well-known/oauth-authorization-server`, `/.well-known/oauth-protected-resource`) and scoped Bearer tokens (`lsi_live_...` from `/console`; legacy `lit_sk_...` keys remain supported), plus a local `stdio` bridge (`logic mcp serve`).
3. **Logic CLI (`logic` — `packages/logic-cli`):**
   - Zero-dependency terminal agent and MCP stdio bridge distributed via self-hosted verified tarball (`public/downloads/logic-cli.tgz`) and `install.sh`, supporting `logic login`, streaming responses, slash commands (`/code-search`, `/diff`, `/review`, `/loop`, `/mcp`), dynamic `SKILL.md` discovery, and an `allow` / `ask` / `deny` command safety harness.
4. **Cross-Platform Native Shells:**
   - **Desktop (`apps/logic-desktop`):** Tauri v2 shell targeting macOS (`.dmg`) and Windows (`.exe`) with RFC 8252 loopback OAuth (`127.0.0.1`), native vibrancy/Mica, macOS trackpad haptics (`NSHapticFeedbackManager`), global shortcut (`Cmd/Ctrl + Shift + L`), system tray, and native notifications.
   - **Mobile (`apps/logic-mobile`):** Capacitor v7 shell targeting Android (`.apk` / `.aab`) and iOS (`.ipa` + instant `.mobileconfig` webclip profile) with custom-scheme OAuth deep-link callback (`logic-si://`), safe-area visual viewport lock, hardware back handling, and Light/Dark status-bar sync.
5. **Security & Data Layer:**
   - **Supabase PostgreSQL** with fail-closed `auth.uid()` Row-Level Security (RLS) across workspace conversations, `logic_projects`, `logic_project_files`, `user_notifications`, API keys, OAuth tokens, and client/staff portals.
   - **Upstash Redis / Vercel KV** sliding-window rate limiting (fail-closed in production) and **Zod** schema validation across API routes.

---

## Quickstart

### 1. Local Web Development

```bash
# Clone the repository
git clone https://github.com/vikashsaravanann/logicintelligencetechnologies.git
cd logicintelligencetechnologies

# Install dependencies
npm install

# Configure environment variables (see .env.example for all options)
cp .env.example .env.local

# Start local Next.js dev server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

### 2. Install Logic CLI (`logic`)

```bash
curl -fsSL https://www.logicintelligencetechnologies.in/install.sh | bash
logic login
```

### 3. Connect Universal MCP Client

Connect Cursor, Claude Desktop, VS Code, Codex, or any MCP client over **Streamable HTTP**:

```json
{
  "mcpServers": {
    "logic-super-intelligence": {
      "url": "https://www.logicintelligencetechnologies.in/api/mcp"
    }
  }
}
```

Or run the local **stdio** bridge via Logic CLI:

```json
{
  "mcpServers": {
    "logic-super-intelligence": {
      "command": "logic",
      "args": ["mcp", "serve"]
    }
  }
}
```

---

## Verification Commands

```bash
npm run check:brand  # Brand wording & compliance check
npm run typecheck    # TypeScript strict typecheck (tsc --noEmit)
npm run lint         # ESLint check
npm test             # Full unit, integration, security & email test suite
npm run build        # Production Next.js build
```

---

## Repository Structure

```text
logicintelligencetechnologies/
├── apps/
│   ├── logic-desktop/   # Tauri v2 desktop app (macOS & Windows)
│   └── logic-mobile/    # Capacitor v7 mobile shell (Android & iOS)
├── packages/
│   ├── logic-cli/       # Official terminal CLI + MCP stdio bridge
│   └── logic-mcp/       # Standalone MCP stdio package
├── emails/              # React Email dual-template components
├── public/              # Static assets, OG previews & verified CLI tarballs
├── supabase/
│   ├── migrations/      # PostgreSQL schemas & fail-closed RLS policies
│   └── templates/       # Pre-rendered Supabase Auth HTML templates
├── src/
│   ├── app/             # Next.js App Router pages & REST/MCP/SSE API routes
│   ├── components/      # Shared UI, checkout & Liquid Glass components
│   ├── config/          # Models, plans, company constants & Zod env parser
│   ├── features/        # Logic SI workspace, Projects, Home & Portal UIs
│   └── lib/             # Supabase clients, RAG/CRAG, MCP server, Email & Projects memory
├── tests/               # Unit, integration, navigation & security suites
└── docs/                # Architecture, deployment & governance documentation
```

Further documentation: [docs/architecture.md](docs/architecture.md) · [docs/company-information.md](docs/company-information.md) · [docs/ai-architecture.md](docs/ai-architecture.md)

---

## Roadmap

Current priorities and proposed work are tracked in the repository's [GitHub Issues](https://github.com/vikashsaravanann/logicintelligencetechnologies/issues). Open a feature request with the workflow gap and desired outcome so proposals can be evaluated against the project's security, privacy, and product requirements.

---

## Contributing, Security & License

- **Contributing:** See [CONTRIBUTING.md](CONTRIBUTING.md)
- **Code of Conduct:** See [CODE_OF_CONDUCT.md](CODE_OF_CONDUCT.md)
- **Security Policy:** See [SECURITY.md](SECURITY.md)
- **Changelog:** See [CHANGELOG.md](CHANGELOG.md)
- **Maintainer:** Vikash Saravanan (`vikash@logicintelligencetechnologies.in` · `hello@logicintelligencetechnologies.in`)
- **License:** Released under the [MIT License](LICENSE).
