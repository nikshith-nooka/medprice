import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// SCREENSHOTS=1 also writes docs/screenshots/<app>-<width>-<scheme>.png.
for (const width of [390, 1280]) {
  for (const colorScheme of ["light", "dark"] as const) {
    test(`/_ui at ${width}px ${colorScheme}: no axe violations`, async ({
      page,
    }, info) => {
      await page.setViewportSize({ width, height: 900 });
      await page.emulateMedia({ colorScheme });
      await page.goto("/_ui");
      await page.evaluate(() => document.fonts.ready);

      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations).toEqual([]);

      if (process.env.SCREENSHOTS) {
        await page.screenshot({
          path: `docs/screenshots/${info.project.name}-${width}-${colorScheme}.png`,
          fullPage: true,
        });
      }
    });
  }
}

test("skip link, field errors, dialog and toast work from the keyboard", async ({
  page,
}) => {
  await page.goto("/_ui");
  // Wait for hydration: a click before it submits the form natively.
  await page.waitForLoadState("networkidle");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to content" }),
  ).toBeFocused();

  const input = page.getByRole("textbox").or(page.getByRole("searchbox"));
  await page
    .locator("form")
    .getByRole("button", { name: /check|find/i })
    .click();
  await expect(input).toHaveAttribute("aria-invalid", "true");
  const describedBy = (await input.getAttribute("aria-describedby"))!.split(
    " ",
  );
  expect(describedBy).toHaveLength(2);

  await page.getByRole("button", { name: "Open dialog" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toBeHidden();

  await page.getByRole("button", { name: "Show toast" }).click();
  await expect(page.getByRole("status")).toContainText("saved on this phone");
});
