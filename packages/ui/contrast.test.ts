import { readFileSync } from "node:fs";
import { expect, test } from "vitest";

/** WCAG 2 contrast ratio of two #rrggbb colours. */
export function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

test("contrast matches known WCAG values", () => {
  expect(contrast("#000000", "#ffffff")).toBeCloseTo(21, 5);
  expect(contrast("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
});

/** Custom properties of an app.css: light from :root, dark from the media block. */
function tokens(css: string, scheme: "light" | "dark") {
  const [light, dark = ""] = css.split("prefers-color-scheme: dark");
  const read = (block: string) =>
    Object.fromEntries(
      [...block.matchAll(/--([\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2]]),
    );
  const vars = { ...read(light!), ...(scheme === "dark" ? read(dark) : {}) };
  const resolve = (v: string): string => {
    const ref = /^var\(--([\w-]+)\)$/.exec(v);
    return ref ? resolve(vars[ref[1]!]!) : v;
  };
  return (name: string) => resolve(vars[name]!);
}

// [text, background, minimum]: 4.5 for text, 3 for focus rings and borders.
const pairs: Record<string, Array<[string, string, number]>> = {
  rti: [
    ["fg", "bg", 4.5],
    ["muted", "bg", 4.5],
    ["link", "bg", 4.5],
    ["danger", "bg", 4.5],
    ["on-accent", "accent", 4.5],
    ["fg", "surface", 4.5],
    ["link", "surface", 4.5],
    ["danger", "surface", 4.5],
    ["accent", "bg", 3],
    ["border", "bg", 3],
    ["focus", "bg", 3],
  ],
  medprice: [
    ["fg", "bg", 4.5],
    ["muted", "bg", 4.5],
    ["accent", "bg", 4.5],
    ["danger", "bg", 4.5],
    ["on-accent", "accent", 4.5],
    ["fg", "surface", 4.5],
    ["muted", "surface", 4.5],
    ["accent", "surface", 4.5],
    ["danger", "surface", 4.5],
    ["border", "bg", 3],
    ["focus", "bg", 3],
  ],
};

for (const app of Object.keys(pairs)) {
  const css = readFileSync(
    `${import.meta.dirname}/../../apps/${app}/app/app.css`,
    "utf8",
  );
  for (const scheme of ["light", "dark"] as const) {
    test(`${app} ${scheme} tokens meet WCAG AA`, () => {
      const token = tokens(css, scheme);
      const rows = pairs[app]!.map(([fg, bg, min]) => {
        const ratio = contrast(token(fg), token(bg));
        return {
          pair: `${fg} ${token(fg)} on ${bg} ${token(bg)}`,
          ratio: +ratio.toFixed(2),
          min,
        };
      });
      console.table(rows);
      expect(rows.filter((r) => r.ratio < r.min)).toEqual([]);
    });
  }
}
