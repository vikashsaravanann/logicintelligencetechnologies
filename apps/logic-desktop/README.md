# Logic Super Intelligence Desktop App (Tauri v2)

Native macOS (`.dmg`) and Windows (`.exe` / `.msi`) desktop shell wrapping `https://www.logicintelligencetechnologies.in/logic`.

## Building Without Apple Developer Program Certificate
1. `tauri.conf.json` configures `"signingIdentity": null` and `"certificateThumbprint": null` so builds succeed locally and in GitHub Actions without paid Apple/Windows EV certificates.
2. When opening the unsigned Beta `.dmg` on macOS, right-click the app in Applications and select **Open** (or clear quarantine if prompted).
3. On Windows SmartScreen, choose **More info -> Run anyway**.

## Prerequisites
- Rust toolchain (`curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh` or `brew install rustup`)
- Node.js >= 20
- Install Tauri CLI (`npm install` inside `apps/logic-desktop`)
- Run `npm run build` inside `apps/logic-desktop`, or trigger `.github/workflows/desktop-release.yml` via `workflow_dispatch` on GitHub Actions.
