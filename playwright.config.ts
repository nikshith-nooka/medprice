import { defineConfig } from "@playwright/test";

const apps = [{ name: "medprice", port: 5175 }];

export default defineConfig({
  testDir: "e2e",
  // playwright.prod.config.ts
  testIgnore: ["prod-headers.spec.ts", "offline.spec.ts"],
  projects: apps.map(({ name, port }) => ({
    name,
    use: { baseURL: `http://localhost:${port}` },
  })),
  webServer: apps.map(({ name, port }) => ({
    command: `npm run dev -w @civic/${name} -- --port ${port} --strictPort`,
    url: `http://localhost:${port}/_ui`,
    reuseExistingServer: !process.env.CI,
  })),
});
