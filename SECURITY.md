# Security Policy

**Logic Intelligence Technologies** takes security, user data privacy, and fail-closed authorization seriously.

---

## Reporting a Vulnerability

If you discover a security vulnerability in this repository, **please do NOT open a public GitHub issue**.

Report it privately to our founder and security team:

- **Primary Contact:** [hello@logicintelligencetechnologies.in](mailto:hello@logicintelligencetechnologies.in)
- **Founder / Maintainer:** [vikash@logicintelligencetechnologies.in](mailto:vikash@logicintelligencetechnologies.in)

Please include:
1. A clear description of the vulnerability and affected route, package, or component.
2. Step-by-step reproduction instructions or a minimal proof-of-concept.
3. Potential security impact (e.g., RLS bypass, SSRF, XSS, OAuth token leak, or CLI/MCP command execution).

---

## Response SLA

- **Acknowledgment:** Within **48 hours** of report receipt.
- **Triage & Assessment:** Within **7 days**, including confirmation and severity classification.
- **Remediation:** Critical vulnerabilities are prioritized for immediate patching and coordinated disclosure once deployed.

---

## Supported Scope

- Web Platform & `/logic` Workspace (`src/app/**`, `src/features/**`)
- Universal MCP Server & OAuth 2.1 Endpoints (`/api/mcp`, `/.well-known/*`, `/api/oauth/*`)
- Supabase PostgreSQL RLS & Storage Policies (`supabase/migrations/**`)
- Logic CLI (`packages/logic-cli/**`, `packages/logic-mcp/**`)
- Desktop (`apps/logic-desktop/**`) and Mobile (`apps/logic-mobile/**`) Native Shells

---

## Responsible Disclosure Safe Harbor

We ask researchers to test strictly against your own accounts, avoid degrading production availability (no DoS/spam), and allow reasonable time for remediation before public disclosure. No formal bug bounty program is active at this time; valid reports are gratefully credited upon coordinated release when desired.
