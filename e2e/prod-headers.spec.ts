import { expect, type APIRequestContext, test } from "@playwright/test";

// Runs only under playwright.prod.config.ts: the built Workers, not the dev server.

const ROUTES: Record<string, string[]> = {
  rti: [
    "/",
    "/?lang=hi",
    "/draft",
    "/cases",
    "/cases/x",
    "/cases/x/appeal",
    "/act",
    "/act/s1(1)",
    "/about",
    "/_ui",
    "/no-such-page",
    "/api/transcribe",
    "/api/reminders",
  ],
  medprice: ["/", "/?q=paracetamol", "/m/264", "/m/999999", "/_ui", "/nope"],
  home: ["/", "/nope"],
};
// The homepage ships no JavaScript: script-src 'none' and no nonce.
const NO_SCRIPTS = new Set(["home"]);
const isPage = (path: string) => !path.startsWith("/api/");

async function headersOf(request: APIRequestContext, path: string) {
  const res = await request.get(path);
  return { h: res.headers(), body: await res.text() };
}

for (const app of Object.keys(ROUTES)) {
  for (const path of ROUTES[app]!) {
    test(`${app} ${path}: production headers`, async ({ request, page }) => {
      test.skip(test.info().project.name !== app);

      const a = await headersOf(request, path);
      const b = await headersOf(request, path);
      const csp = a.h["content-security-policy"] ?? "";
      const scriptSrc = /script-src([^;]*)/.exec(csp)?.[1] ?? "";
      const nonce = /'nonce-([^']+)'/.exec(scriptSrc)?.[1];
      expect(scriptSrc).not.toContain("'unsafe-inline'");
      if (NO_SCRIPTS.has(app)) {
        expect(scriptSrc.trim()).toBe("'none'");
        expect(csp).toContain("default-src 'none'");
      } else {
        expect(nonce, "script-src nonce").toBeTruthy();
        expect(b.h["content-security-policy"]).not.toContain(
          `'nonce-${nonce}'`,
        );
        expect(csp).toContain("object-src 'none'");
      }
      expect(csp).toContain("frame-ancestors 'none'");
      expect(a.h["x-content-type-options"]).toBe("nosniff");
      expect(a.h["referrer-policy"]).toBe("strict-origin-when-cross-origin");
      expect(a.h["permissions-policy"]).toContain("camera=()");
      expect(a.h["strict-transport-security"]).toBe("max-age=31536000");
      if (!isPage(path)) return;

      // Every script tag carries this response's nonce (none on the homepage).
      const tags = a.body.match(/<script\b[^>]*>/g) ?? [];
      if (NO_SCRIPTS.has(app)) expect(tags).toEqual([]);
      else {
        expect(tags.length).toBeGreaterThan(0);
        for (const tag of tags) expect(tag).toContain(`nonce="${nonce}"`);
      }

      const violations: string[] = [];
      page.on("console", (m) => {
        if (/Content.Security.Policy/i.test(m.text()))
          violations.push(m.text());
      });
      await page.goto(path, { waitUntil: "networkidle" });
      expect(violations).toEqual([]);
    });
  }
}
