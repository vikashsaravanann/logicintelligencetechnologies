import { expect, test } from "@playwright/test";

test("console landing keeps its brand on one line and navigation accessible at all target widths", async ({ page }) => {
  for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920, 3840]) {
    await page.setViewportSize({ width, height: width >= 1920 ? 2160 : 900 });
    await page.goto("/console");

    const brand = page.getByText("Logic Console", { exact: true });
    await expect(brand).toBeVisible();
    await expect(brand).toHaveClass(/whitespace-nowrap/);

    const documentWidth = await page.evaluate(() => document.documentElement.scrollWidth);
    expect(documentWidth, `horizontal overflow at ${width}px`).toBeLessThanOrEqual(width + 2);

    if (width < 768) {
      const openButton = page.getByRole("button", { name: "Open console navigation" });
      await expect(openButton).toBeVisible();
      await openButton.click();
      const mobileNav = page.getByRole("navigation", { name: "Mobile console navigation" });
      await expect(mobileNav).toBeVisible();
      await expect(mobileNav.getByRole("link", { name: "API reference" })).toBeVisible();
      await expect(mobileNav.getByRole("link", { name: "Contact sales" })).toBeVisible();
      await page.getByRole("button", { name: "Close console navigation" }).click();
      await expect(mobileNav).toBeHidden();
    } else {
      await expect(page.getByRole("navigation", { name: "Console navigation" })).toBeVisible();
    }
  }
});
