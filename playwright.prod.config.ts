import { defineConfig } from "@playwright/test";

// The production builds, served by `vite preview`, which runs the built Worker
// in workerd, so these are the real response headers (civic-stack #54).
const apps = [{ name: "medprice", port: 4175 }];

export default defineConfig({
  testDir: "e2e",
  // The service worker caches only in a build, so the offline check is here.
  testMatch: ["prod-headers.spec.ts", "offline.spec.ts"],
  projects: apps.map(({ name, port }) => ({
    name,
    use: { baseURL: `http://localhost:${port}` },
  })),
  webServer: apps.map(({ name, port }) => ({
    command: `npm run build -w @civic/${name} && npm exec -w @civic/${name} -- vite preview --port ${port} --strictPort`,
    url: `http://localhost:${port}/_ui`,
    timeout: 180_000,
    reuseExistingServer: false,
  })),
});
