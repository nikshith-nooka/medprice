import type { Config } from "@react-router/dev/config";

export default {
  ssr: true,
  future: { v8_viteEnvironmentApi: true },
  // Every route in the first page, so links work offline: lazy discovery
  // asks /__manifest about each link before following it.
  routeDiscovery: { mode: "initial" },
} satisfies Config;
