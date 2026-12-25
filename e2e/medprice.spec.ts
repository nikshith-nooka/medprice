import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

// MedPrice only: the rti project runs against another app.
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== "medprice", "MedPrice pages");
});

const BRAND =
  "Brand names aren't in the government list — type the composition printed on the strip.";

test("search works without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${baseURL}/`);
  await page
    .getByLabel("What’s printed on your strip?")
    .fill("Paracetamol 650 mg");
  await page.getByRole("button", { name: "Find generic" }).click();
  await expect(page).toHaveURL(/\?q=Paracetamol\+650\+mg/);
  const first = page.getByRole("link", { name: /Matches your strip/ }).first();
  await expect(first).toHaveAttribute("href", "/m/511");
  await first.click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Paracetamol Tablets IP 650 mg",
  );
  await context.close();
});

test("results update as you type, URL kept in sync", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle"); // hydrated
  await page
    .getByLabel("What’s printed on your strip?")
    .pressSequentially("amlodipine 5", { delay: 30 });
  await expect(page).toHaveURL(/\?q=amlodipine\+5$/);
  await expect(page.getByRole("status")).toContainText(
    "in the list for “amlodipine 5”",
  );
  await expect(
    page.getByRole("link", { name: /Matches your strip/ }).first(),
  ).toHaveAttribute("href", "/m/264");

  // Choosing a pocket opens the medicine page.
  await page
    .getByRole("link", { name: /Matches your strip/ })
    .first()
    .click();
  await expect(page).toHaveURL("/m/264");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Amlodipine Tablets IP 5mg",
  );
});

for (const [name, fail, note] of [
  [
    "no network",
    "abort",
    "You’re offline. This search used the copy of the list saved on this phone",
  ],
  [
    "a server error",
    "500",
    "The server didn’t answer, so these results come from the copy on your phone",
  ],
] as const) {
  test(`with ${name}, search uses the phone's copy and says why`, async ({
    page,
  }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle"); // hydrated
    await page.route("**/*.data*", (route) =>
      fail === "abort" ? route.abort() : route.fulfill({ status: 500 }),
    );
    await page
      .getByLabel("What’s printed on your strip?")
      .pressSequentially("amlodipine 5", { delay: 30 });
    await expect(page.getByText(note)).toContainText("list till 31.12.2025");
    await expect(
      page.getByRole("link", { name: /Matches your strip/ }).first(),
    ).toHaveAttribute("href", "/m/264");
  });
}

test("brand names get the plain message", async ({ page }) => {
  await page.goto("/?q=Dolo%20650");
  await expect(page.getByRole("status")).toHaveText(BRAND);
  await expect(page.locator(".pocket")).toHaveCount(0);
});

test("empty and number-only queries say what to type", async ({ page }) => {
  await page.goto("/?q=");
  await expect(page.getByRole("status")).toContainText(
    "Type the composition printed on your strip",
  );
  await expect(page.getByRole("searchbox")).toHaveAttribute(
    "aria-invalid",
    "true",
  );
  await page.goto("/?q=500%20mg");
  await expect(page.getByRole("status")).toContainText(
    "Add the medicine name as well",
  );
});

test("unknown drug code is a real 404", async ({ page }) => {
  const response = await page.goto("/m/999999");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "No medicine with drug code 999999",
  );
});

test("medicine page: composition, price note, other strengths, headers", async ({
  page,
}) => {
  const response = await page.goto("/m/23");
  const headers = response!.headers();
  expect(headers["content-security-policy"]).toMatch(
    /script-src 'self' 'nonce-[^']+'/,
  );
  expect(headers["x-content-type-options"]).toBe("nosniff");
  expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
  expect(headers["permissions-policy"]).toContain("camera=()");

  await expect(page).toHaveTitle("Paracetamol Tablets IP 500 mg · MedPrice");
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    "content",
    "Paracetamol Tablets IP 500 mg",
  );
  await expect(page.locator(".print")).toContainText("Paracetamol");
  await expect(page.locator(".facts")).toContainText("23");
  await expect(page.getByText("Prices aren’t shown")).toBeVisible();
  const others = page.getByRole("region", {
    name: "Same medicine, other strengths",
  });
  await expect(others.locator('a[href="/m/511"]')).toBeVisible();
  await expect(page.getByRole("contentinfo")).toContainText(
    "Not an official government site.",
  );

  // Copy-link fallback when there's no Web Share.
  await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.evaluate(() => {
    // @ts-expect-error: remove Web Share to test the fallback
    delete Navigator.prototype.share;
  });
  await page.getByRole("button", { name: "Share this medicine" }).click();
  await expect(page.getByRole("status")).toHaveText("Link copied.");
});

// SCREENSHOTS=1 also writes docs/screenshots/medprice/<page>-<width>-<scheme>.png.
const PAGES = [
  ["home", "/"],
  ["results", "/?q=paracetamol%20500%20mg"],
  ["medicine", "/m/23"],
] as const;
for (const [name, path] of PAGES) {
  for (const width of [390, 1280]) {
    for (const colorScheme of ["light", "dark"] as const) {
      test(`${name} at ${width}px ${colorScheme}: no axe violations`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.emulateMedia({ colorScheme });
        await page.goto(path);
        await page.evaluate(() => document.fonts.ready);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations).toEqual([]);
        if (process.env.SCREENSHOTS) {
          await page.screenshot({
            path: `docs/screenshots/medprice/${name}-${width}-${colorScheme}.png`,
            fullPage: true,
          });
        }
      });
    }
  }
}
