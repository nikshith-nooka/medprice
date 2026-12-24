/// <reference types="node" />
import { readFileSync } from "node:fs";
import { describe, expect, test } from "vitest";
import {
  BRAND_MESSAGE,
  buildIndex,
  distance,
  match,
  type Medicine,
} from "./match";

const read = <T>(path: string): T =>
  JSON.parse(readFileSync(new URL(path, import.meta.url), "utf8")) as T;
const index = buildIndex(
  read<{ rows: Medicine[] }>("../../../../data/jan-aushadhi.json").rows,
);
const top = (q: string, k = 3) =>
  match(index, q, k).results.map((r) => r.medicine.drug_code);

test("distance", () => {
  expect(distance("paracetmol", "paracetamol", 2)).toBe(1);
  expect(distance("amoxycillin", "amoxicillin", 2)).toBe(1);
  expect(distance("abc", "xyzxyz", 2)).toBe(3);
});

test("exact salt, strength and form first, then other strengths", () => {
  const r = match(index, "Paracetamol 650 mg", 3);
  expect(r.results[0]?.medicine.drug_code).toBe("511");
  expect(r.results[0]?.tier).toBe("exact");
  expect(r.results[1]?.tier).toBe("other-strength");
});

test("combination order and spelling don't matter", () => {
  expect(top("paracetamol 325 + aceclofenac 100")[0]).toBe("1");
  expect(top("amoxicillin 500 clavulanic acid 125")[0]).toBe("39");
  expect(top("paracetmol 500")[0]).toBe("23");
  expect(match(index, "paracetmol 500").salts[0]).toMatchObject({
    key: "paracetamol",
    typed: "paracetmol",
  });
});

test("brand names get the brand message", () => {
  const r = match(index, "dolo 650");
  expect(r.results).toEqual([]);
  expect(r.message).toBe(BRAND_MESSAGE);
  expect(match(index, "   ").message).toBeUndefined();
});

// Accuracy on apps/medprice/eval/strip-queries.json at merge time (#17).
// The matcher was tuned on the dev half only. CI fails if either drops.
const MEASURED = {
  dev: { top1: 50, top5: 50 },
  "held-out": { top1: 45, top5: 47 },
};

describe("strip-queries eval", () => {
  const { queries } = read<{
    queries: {
      split: "dev" | "held-out";
      query: string;
      expected_drug_codes: string[];
    }[];
  }>("../../eval/strip-queries.json");

  for (const split of ["dev", "held-out"] as const) {
    test(split, () => {
      const qs = queries.filter((q) => q.split === split);
      let top1 = 0;
      let top5 = 0;
      for (const q of qs) {
        const r = match(index, q.query, 5);
        const codes = r.results.map((x) => x.medicine.drug_code);
        const hit = (k: number) =>
          q.expected_drug_codes.length
            ? codes.slice(0, k).some((c) => q.expected_drug_codes.includes(c))
            : codes.length === 0 && r.message === BRAND_MESSAGE;
        if (hit(1)) top1++;
        if (hit(5)) top5++;
      }
      console.log(
        `${split}: top-1 ${top1}/${qs.length}, top-5 ${top5}/${qs.length}`,
      );
      expect(top1).toBeGreaterThanOrEqual(MEASURED[split].top1);
      expect(top5).toBeGreaterThanOrEqual(MEASURED[split].top5);
    });
  }
});
