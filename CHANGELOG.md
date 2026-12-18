# Changelog

All notable changes to **Logic Intelligence Technologies** and **Logic Super Intelligence (`Logic SI`)** are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

---

## [0.1.0] - 2026-12-18

### Added
- **Logic Super Intelligence (`/logic`) Workspace:** Multi-model workspace featuring `Logic Opus 0.1`, `Logic Cadence 0.1`, and `Logic Symphony 0.1`, Light/Dark Liquid Glass UI, mobile visual-viewport keyboard lock, and spinning emblem status indicators.
- **Projects Workspace & Cross-Chat Project Memory:** Expandable sidebar Project folders with nested chats, `Move to project` chat organization, custom Project Instructions, Knowledge Files upload/extraction (`logic_project_files`), and automatic cross-chat project memory assembly (`assembleProjectContext`).
- **Universal MCP Server & OAuth 2.1 PKCE:** Stateless Streamable HTTP endpoint at `/api/mcp` with `/.well-known/*` discovery metadata, dynamic client registration, scoped `lit_sk_...` API key support, and local `stdio` bridge.
- **Logic CLI (`logic`):** Self-hosted verified tarball distribution (`public/downloads/logic-cli.tgz`, `public/install.sh`), `logic login` PKCE flow, interactive slash commands, dynamic `SKILL.md` loading, and `allow`/`ask`/`deny` command safety harness.
- **Cross-Platform Desktop & Mobile Shells:** Tauri v2 desktop app (`apps/logic-desktop` for macOS `.dmg` & Windows `.exe`) with RFC 8252 loopback OAuth and macOS trackpad haptics, plus Capacitor v7 mobile app (`apps/logic-mobile` for Android `.apk`/`.aab` and iOS `.ipa`/`.mobileconfig`).
- **Bi-Directional Swipe Notifications & Settings:** 25-module 0ms zero-reload Settings modal, live Supabase Realtime notifications with left/right swipe-to-delete and `Delete all`, and website-only subscription plans routing (`/logic/plans`) with Cashfree checkout integration.
- **Dual-Template Transactional Email System:** React Email `TemplateAShell` and `TemplateBShell` layouts plus pre-rendered Supabase Auth HTML templates.
- **Open-Source Community & Security Hygiene:** Added `LICENSE` (MIT), `CONTRIBUTING.md`, `SECURITY.md`, `CODE_OF_CONDUCT.md`, `.github/` issue/PR/Dependabot templates, hardened `.gitignore`, and expanded `.env.example`.
