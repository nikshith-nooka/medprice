import { defineConfig } from "@playwright/test";

const apps = [
  { name: "rti", port: 5174 },
  { name: "medprice", port: 5175 },
  { name: "home", port: 5176 },
];

export default defineConfig({
  testDir: "e2e",
  testIgnore: "prod-headers.spec.ts", // playwright.prod.config.ts
  projects: apps.map(({ name, port }) => ({
    name,
    use: { baseURL: `http://localhost:${port}` },
    // The homepage has no /_ui; only its own spec runs against it.
    ...(name === "home" && { testMatch: "home*.spec.ts" }),
  })),
  webServer: apps.map(({ name, port }) => ({
    command: `npm run dev -w @civic/${name} -- --port ${port} --strictPort`,
    url: `http://localhost:${port}${name === "home" ? "/" : "/_ui"}`,
    reuseExistingServer: !process.env.CI,
  })),
});
