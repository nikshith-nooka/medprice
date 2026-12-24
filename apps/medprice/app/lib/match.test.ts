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
import { normaliseQuery, SCRIPT, SYNONYMS, transliterate } from "./query";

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

test("synonyms find the same salt as the name in the list", () => {
  const keys = (q: string) => match(index, q).salts.map((s) => s.key);
  for (const [other, name] of Object.entries(SYNONYMS)) {
    expect(keys(other), other).toEqual(keys(name));
    expect(keys(other).length, other).toBeGreaterThan(0);
  }
  // Already aliases in saltKey.
  expect(keys("furosemide")).toEqual(keys("frusemide"));
  expect(keys("lidocaine")).toEqual(keys("lignocaine"));
  expect(top("co-trimoxazole 800 160")[0]).toBe("89");
});

test("Hindi and Telugu script, digits and romanised words", () => {
  for (const [script, english] of Object.entries(SCRIPT)) {
    if (
      !english ||
      ["tablet", "capsule", "syrup", "injection"].includes(english)
    )
      continue;
    const want = match(index, english).salts.map((s) => s.key);
    expect(want.length, english).toBeGreaterThan(0);
    expect(
      match(index, script).salts.map((s) => s.key),
      script,
    ).toEqual(want);
  }
  expect(normaliseQuery("एटोरवास्टेटिन २० की गोली")).toBe(
    "atorvastatin 20  tablet",
  );
  expect(normaliseQuery("అటోర్వాస్టాటిన్ ౧౦ మాత్రలు")).toBe("atorvastatin 10 tablet");
  expect(normaliseQuery("amlodipine 5 ki goli")).toBe("amlodipine 5  tablet");
  expect(transliterate("डोलो")).toBe("dolo");
  expect(transliterate("డోలో")).toBe("dolo");
  // Not in the table: read by sound.
  expect(top("सेट्रिज़िन 10", 1)).toEqual(["240"]);
  expect(match(index, "డోలో 650").message).toBe(BRAND_MESSAGE);
});

test("list rows with no strength are found by name", () => {
  expect(top("calamine", 1)).toEqual(["115"]);
  expect(top("ORS")).toContain("312");
  expect(top("insulin pen", 1)).toEqual(["1460"]);
  expect(top("rabies vaccine", 1)).toEqual(["574"]);
  expect(top("hpv vaccine", 1)).toEqual(["2819"]);
  expect(top("ragi sticks", 1)).toEqual(["2783"]);
  // A left-out word is not a misspelling: no "read as" note.
  expect(match(index, "glucose powder").salts[0]).not.toHaveProperty("typed");
});

test("brand names get the brand message", () => {
  const r = match(index, "dolo 650");
  expect(r.results).toEqual([]);
  expect(r.message).toBe(BRAND_MESSAGE);
  expect(match(index, "   ").message).toBeUndefined();
});

// Accuracy at merge time; each matcher change was tuned on the dev half only.
// CI fails if any number drops.
// strip-queries.json: English strip text (#17).
// indic-queries.json: Hindi/Telugu script, romanised, synonyms, no strength (#36).
const MEASURED = {
  "strip-queries.json": {
    dev: { top1: 50, top5: 50 },
    "held-out": { top1: 45, top5: 47 },
  },
  "indic-queries.json": {
    dev: { top1: 30, top5: 30 },
    "held-out": { top1: 30, top5: 30 },
  },
};

for (const [file, measured] of Object.entries(MEASURED)) {
  describe(`${file} eval`, () => {
    const { queries } = read<{
      queries: {
        split: "dev" | "held-out";
        query: string;
        expected_drug_codes: string[];
      }[];
    }>(`../../eval/${file}`);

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
          `${file} ${split}: top-1 ${top1}/${qs.length}, top-5 ${top5}/${qs.length}`,
        );
        expect(top1).toBeGreaterThanOrEqual(measured[split].top1);
        expect(top5).toBeGreaterThanOrEqual(measured[split].top5);
      });
    }
  });
}
