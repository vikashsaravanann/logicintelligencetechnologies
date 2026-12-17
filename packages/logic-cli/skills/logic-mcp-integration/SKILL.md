---
name: Logic MCP Integration
description: Configure Streamable HTTP MCP (/api/mcp), OAuth 2.1 PKCE discovery, and zero-stdout stdio bridges across editors.
---
# Logic MCP Integration

1. Remote Streamable HTTP URL: `https://www.logicintelligencetechnologies.in/api/mcp`.
2. Discovery metadata is published at `/.well-known/oauth-protected-resource` and `/.well-known/oauth-authorization-server`.
3. For local stdio transport (`logic mcp serve` or `npx -y https://www.logicintelligencetechnologies.in/downloads/logic-mcp.tgz`), keep stdout strictly limited to valid JSON-RPC frames; log diagnostics only to stderr.
