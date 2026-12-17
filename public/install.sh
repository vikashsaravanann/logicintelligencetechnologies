#!/usr/bin/env bash
set -euo pipefail

# Logic Super Intelligence CLI Installer (macOS / Linux / WSL)
# Logic Intelligence Technologies — https://www.logicintelligencetechnologies.in

BASE_URL="${LOGIC_INSTALL_BASE_URL:-https://www.logicintelligencetechnologies.in}"
TARBALL_URL="${BASE_URL}/downloads/logic-cli.tgz"
SHA_URL="${BASE_URL}/downloads/logic-cli.tgz.sha256"

OS_NAME="$(uname -s 2>/dev/null || echo Unknown)"
ARCH_NAME="$(uname -m 2>/dev/null || echo unknown)"
if grep -qi microsoft /proc/version 2>/dev/null; then
  OS_LABEL="WSL (${OS_NAME} ${ARCH_NAME})"
else
  OS_LABEL="${OS_NAME} (${ARCH_NAME})"
fi

echo "Installing Logic Super Intelligence CLI on ${OS_LABEL}..."

if ! command -v curl >/dev/null 2>&1; then
  echo "Error: curl is required to download Logic CLI." >&2
  exit 1
fi

if ! command -v node >/dev/null 2>&1; then
  echo "Error: Node.js (>= 20) is required." >&2
  if [ "$OS_NAME" = "Darwin" ]; then
    echo "Install cleanly via Homebrew: brew install node" >&2
  else
    echo "Install via nvm or https://nodejs.org/ (v20 LTS or newer)." >&2
  fi
  exit 1
fi

NODE_MAJOR="$(node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0)"
if [ "$NODE_MAJOR" -lt 20 ]; then
  echo "Error: Node.js >= 20 is required (detected $(node -v 2>/dev/null || echo unknown))." >&2
  echo "Upgrade Node.js from https://nodejs.org/ or 'nvm install 22'." >&2
  exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
  echo "Error: npm was not found alongside Node.js." >&2
  exit 1
fi

TMP_DIR="$(mktemp -d 2>/dev/null || mktemp -d -t logic-cli)"
cleanup() {
  rm -rf "$TMP_DIR"
}
trap cleanup EXIT INT TERM

TGZ_PATH="${TMP_DIR}/logic-cli.tgz"
SHA_PATH="${TMP_DIR}/logic-cli.tgz.sha256"

echo "Downloading verified package from ${TARBALL_URL}..."
curl -fsSL "$TARBALL_URL" -o "$TGZ_PATH"
curl -fsSL "$SHA_URL" -o "$SHA_PATH"

EXPECTED_SHA="$(awk '{print $1}' "$SHA_PATH" | tr -d '\r\n')"
if [ -z "$EXPECTED_SHA" ]; then
  echo "Error: Could not read expected SHA-256 checksum." >&2
  exit 1
fi

if command -v shasum >/dev/null 2>&1; then
  ACTUAL_SHA="$(shasum -a 256 "$TGZ_PATH" | awk '{print $1}')"
elif command -v sha256sum >/dev/null 2>&1; then
  ACTUAL_SHA="$(sha256sum "$TGZ_PATH" | awk '{print $1}')"
else
  ACTUAL_SHA="$(node -e "const fs=require('fs'),c=require('crypto');process.stdout.write(c.createHash('sha256').update(fs.readFileSync(process.argv[1])).digest('hex'))" "$TGZ_PATH")"
fi

if [ "$ACTUAL_SHA" != "$EXPECTED_SHA" ]; then
  echo "Error: SHA-256 verification failed! Expected ${EXPECTED_SHA}, got ${ACTUAL_SHA}." >&2
  exit 1
fi
echo "SHA-256 checksum verified (${ACTUAL_SHA:0:12}…)."

INSTALL_LOG="${TMP_DIR}/npm-install.log"
if ! npm install -g "$TGZ_PATH" >"$INSTALL_LOG" 2>&1; then
  if grep -qiE "EACCES|permission denied" "$INSTALL_LOG"; then
    echo "" >&2
    echo "Global npm directory requires elevated permissions. Configure a clean user prefix:" >&2
    echo "  mkdir -p ~/.npm-global && npm config set prefix '~/.npm-global'" >&2
    echo "  export PATH=\"\$HOME/.npm-global/bin:\$PATH\"" >&2
    echo "Then re-run:" >&2
    echo "  curl -fsSL ${BASE_URL}/install.sh | bash" >&2
  else
    cat "$INSTALL_LOG" >&2
  fi
  echo "" >&2
  echo "Direct no-install run anytime:" >&2
  echo "  npx -y ${TARBALL_URL} --help" >&2
  exit 1
fi

echo ""
if command -v logic >/dev/null 2>&1; then
  VERSION_OUT="$(logic --version 2>/dev/null || echo 'installed')"
  echo "Installed ${VERSION_OUT} cleanly!"
  echo ""
  echo "Next steps:"
  echo "  logic login   # Authenticate via Google, GitHub, or API key"
  echo "  logic         # Launch interactive Logic Super Intelligence CLI"
  echo ""
  echo "Or run anywhere without global install:"
  echo "  npx -y ${TARBALL_URL} login"
else
  NPM_BIN="$(npm prefix -g 2>/dev/null)/bin"
  SHELL_RC="~/.bashrc"
  if [ "${SHELL:-}" = "/bin/zsh" ] || [ "$OS_NAME" = "Darwin" ]; then
    SHELL_RC="~/.zshrc"
  fi
  echo "Installed Logic CLI, but 'logic' is not yet on your PATH."
  echo "Add npm global binaries to your shell:"
  echo "  echo 'export PATH=\"${NPM_BIN}:\$PATH\"' >> ${SHELL_RC} && export PATH=\"${NPM_BIN}:\$PATH\""
  echo "Then run: logic login"
fi
