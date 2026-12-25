import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cloudflare } from "@cloudflare/vite-plugin";
import { reactRouter } from "@react-router/dev/vite";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, type Plugin } from "vite";

/**
 * Fills in build/client/sw.js's VERSION and SHELL: "/" and every built file
 * the browser may ask for, so search works offline. VERSION is a hash of all
 * of it, so a new build gets a new cache and the old one is deleted. Runs
 * after the server build, which writes React Router's assets/manifest-*.js
 * into the client folder.
 */
function precacheSw(): Plugin {
  return {
    name: "precache-sw",
    apply: "build",
    applyToEnvironment: (env) => env.name === "ssr",
    writeBundle() {
      const out = join(import.meta.dirname, "build/client");
      const skip =
        /^(sw\.js|_headers|\.assetsignore|\.vite\/.*|.*\.txt|.*\.map)$/;
      const files = readdirSync(out, { recursive: true, withFileTypes: true })
        .filter((f) => f.isFile())
        .map((f) => join(f.parentPath, f.name).slice(out.length + 1))
        .filter((f) => !skip.test(f))
        .sort();
      const hash = createHash("sha256");
      for (const f of files) hash.update(f).update(readFileSync(join(out, f)));
      const fill: [string, unknown][] = [
        ["VERSION", hash.digest("hex").slice(0, 12)],
        ["SHELL", ["/", ...files.map((f) => `/${f}`)]],
      ];
      const sw = join(out, "sw.js");
      let src = readFileSync(sw, "utf8");
      for (const [name, value] of fill) {
        const re = new RegExp(`^const ${name} = .*;$`, "m");
        if (!re.test(src)) throw new Error(`sw.js: no "const ${name} = …;"`);
        src = src.replace(
          re,
          () => `const ${name} = ${JSON.stringify(value)};`,
        );
      }
      writeFileSync(sw, src);
    },
  };
}

export default defineConfig({
  plugins: [
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tailwindcss(),
    reactRouter(),
    precacheSw(),
  ],
});
