#!/usr/bin/env bash
set -euo pipefail

# Logic Super Intelligence CLI Installer (macOS / Linux)
# Logic Intelligence Technologies — https://www.logicintelligencetechnologies.in

echo "Installing Logic Super Intelligence CLI..."

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js (>= 20) is required. Install from https://nodejs.org/ or 'brew install node'." >&2
  exit 1
fi

NODE_MAJOR=$(node -p "process.versions.node.split('.')[0]")
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "Error: Node.js >= 20 required (detected v$(node -v))." >&2
  exit 1
fi

if command -v npm >/dev/null 2>&1; then
  npm install -g @logic-intelligence/cli || {
    echo "Fallback: run CLI anytime via 'npx -y @logic-intelligence/cli'"
    exit 0
  }
  echo ""
  echo "Installed! Run 'logic login' to authenticate via OAuth 2.1 or 'logic --help'."
else
  echo "Error: npm not found alongside Node.js." >&2
  exit 1
fi
