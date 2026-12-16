---
name: Tailwind Dark & Light Mode Inversion
description: Guarantee crisp high-contrast Light, Dark, and System themes using semantic CSS tokens across inputs, modals, and cards.
---
# Dark & Light Theme Inversion

1. Never leave raw `bg-white` or hardcoded `#FFFFFF` backgrounds on theme-aware Settings, Console, Docs, or Chat modals without inverse semantic tokens (`var(--lit-bg)`, `var(--lit-surface)`, `var(--lit-field-bg)`, `var(--lit-ink)`).
2. Ensure `<input>`, `<textarea>`, and native `<select>` elements inherit explicit contrast-safe background, text, border, and browser autofill rules in Dark Mode.
3. Verify WCAG contrast ratio >= 4.5:1 across both themes.
