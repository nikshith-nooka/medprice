import { expect, test } from "@playwright/test";

// Runs only under playwright.prod.config.ts: the service worker caches
// nothing in development.

test("after one visit, search and medicine pages work with no network", async ({
  page,
  context,
}) => {
  const csp: string[] = [];
  page.on("console", (m) => {
    if (/Content.Security.Policy/i.test(m.text())) csp.push(m.text());
  });

  await page.goto("/");
  // Installed (shell saved) and in control of this page.
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller)
      await new Promise((r) =>
        navigator.serviceWorker.addEventListener("controllerchange", r),
      );
  });
  await page.goto("/m/264"); // opened once while online
  await context.setOffline(true);

  // A search typed into the address bar: the saved "/" searches in the browser.
  await page.goto("/?q=paracetamol%20650");
  await expect(page.getByRole("status")).toContainText(
    "in the list for “paracetamol 650”",
  );
  await expect(page.getByText("You’re offline.")).toContainText(
    "list till 31.12.2025",
  );
  const first = page.getByRole("link", { name: /Matches your strip/ }).first();
  await expect(first).toHaveAttribute("href", "/m/511");

  // A medicine never opened online: its page comes from the browser's copy.
  await first.click();
  await expect(page).toHaveURL("/m/511");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Paracetamol Tablets IP 650 mg",
  );
  await expect(
    page.getByRole("region", { name: "Same medicine, other strengths" }),
  ).toContainText("500");

  // Typing on the hydrated page searches as you type.
  await page.goto("/");
  await page
    .getByLabel("What’s printed on your strip?")
    .pressSequentially("amlodipine 5", { delay: 30 });
  await expect(
    page.getByRole("link", { name: /Matches your strip/ }).first(),
  ).toHaveAttribute("href", "/m/264");

  // A medicine page opened online reloads from the saved copy.
  await page.goto("/m/264");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Amlodipine Tablets IP 5mg",
  );

  // A page that was never saved says so, and points to search.
  await page.goto("/m/23");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "You are offline",
  );

  expect(csp).toEqual([]);
});
