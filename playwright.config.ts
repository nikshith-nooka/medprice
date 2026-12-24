import { defineConfig } from "@playwright/test";

const apps = [
  { name: "rti", port: 5174 },
  { name: "medprice", port: 5175 },
];

export default defineConfig({
  testDir: "e2e",
  testIgnore: "prod-headers.spec.ts", // playwright.prod.config.ts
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
