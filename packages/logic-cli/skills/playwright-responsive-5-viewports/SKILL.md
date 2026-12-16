---
name: 5-Viewport Responsive Playwright Audit
description: Verify pages cleanly across Mobile (390px), Tablet (768px), Laptop (1280px), Desktop (1440px), and TV (1920px) in Light & Dark mode.
---
# 5-Viewport Responsive Audit

1. Test target routes at `390x844`, `768x1024`, `1280x800`, `1440x900`, and `1920x1080`.
2. Assert `document.documentElement.scrollWidth <= window.innerWidth` (zero horizontal overflow).
3. Assert interactive controls have readable contrast, minimum touch targets (>= 40px on mobile), and zero console errors.
