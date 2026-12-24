/// <reference types="node" />
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { parse, saltKey } from "./composition";

const brief = (name: string) =>
  parse(name).salts.map((s) => [s.key, s.strength?.amount, s.strength?.unit]);

test("combination with 'and'", () => {
  const c = parse("Aceclofenac 100mg and Paracetamol 325mg Tablets");
  expect(brief("Aceclofenac 100mg and Paracetamol 325mg Tablets")).toEqual([
    ["aceclofenac", 100, "mg"],
    ["paracetamol", 325, "mg"],
  ]);
  expect(c.form).toBe("tablet");
});

test("strength after form and IP", () => {
  expect(brief("Paracetamol Tablets IP 500 mg")).toEqual([
    ["paracetamol", 500, "mg"],
  ]);
});

test("strengths in brackets and '+'", () => {
  expect(brief("Rabeprazole (20 Mg) + Mosapride (15Mg) Tablet")).toEqual([
    ["rabeprazole", 20, "mg"],
    ["mosapride", 15, "mg"],
  ]);
});

test("slashed strengths are shared out in order", () => {
  expect(
    brief("Gliclazide + Pioglitazone + Metformin Tablet (30/15/500 Mg)"),
  ).toEqual([
    ["gliclazide", 30, "mg"],
    ["pioglitazone", 15, "mg"],
    ["metformin", 500, "mg"],
  ]);
  expect(brief("Lopinavir and Ritonavir Tablets IP (200mg + 50mg)")).toEqual([
    ["lopinavir", 200, "mg"],
    ["ritonavir", 50, "mg"],
  ]);
});

test("% w/w, per 5 ml, IU, mcg, g and Indian digit grouping", () => {
  const cream = parse("Clotrimazole Cream IP 1% w/w");
  expect(cream.form).toBe("cream");
  expect(cream.salts[0]?.strength).toMatchObject({ amount: 1, unit: "%" });

  const syrup = parse("Paracetamol Oral Suspension IP 250mg per 5ml");
  expect(syrup.form).toBe("oral suspension");
  expect(syrup.salts[0]?.strength).toMatchObject({
    amount: 250,
    per: { value: 5, unit: "ml" },
  });

  expect(brief("Cholecalciferol Soft Gelatin Capsule 60000 IU")).toEqual([
    ["vitamin d3", 60000, "IU"],
  ]);
  expect(brief("Thyroxine Sodium Tablets IP 75mcg")).toEqual([
    ["thyroxine", 0.075, "mg"],
  ]);
  expect(brief("Meropenem Injection IP 1 g")).toEqual([
    ["meropenem", 1000, "mg"],
  ]);
  expect(brief("Streptokinase Injection IP 15,00,000 IU")).toEqual([
    ["streptokinase", 1500000, "IU"],
  ]);
  expect(
    brief("Colistimethate Sodium for Injection IP 4.5 Million IU"),
  ).toEqual([["colistimethate", 4500000, "IU"]]);
});

test("release types", () => {
  expect(parse("Diclofenac Gastro-Resistant Tablets IP 50 mg").release).toBe(
    "gastro-resistant",
  );
  expect(
    parse("Metformin Hydrochloride Sustained Release Tablets IP 1000 mg")
      .release,
  ).toBe("prolonged release");
  expect(
    parse("Telmisartan 40mg + Cilnidipine 10mg + Metoprolol ER 25 Tablets")
      .release,
  ).toBe("prolonged release");
});

test("salt spellings share a key", () => {
  expect(saltKey("Amoxycillin")).toBe(saltKey("amoxicillin"));
  expect(saltKey("Potassium Clavulanate")).toBe(saltKey("Clavulanic Acid"));
  expect(saltKey("Metformin Hydrchloride")).toBe("metformin");
  expect(saltKey("Lignocaine")).toBe(saltKey("lidocaine"));
  expect(saltKey("Sodium Citrate")).toBe("sodium citrate"); // nothing but counter-ions: kept
});

test("pack comes from unit_size", () => {
  expect(parse("Paracetamol Tablets IP 500 mg", "10's").pack).toBe("10's");
});

// Coverage over the whole list: rows parsed into at least one salt with a
// strength. 2,058 of 2,111 when this was written; the 53 others are listed
// in the PR for #17 (foods, vaccines, multivitamins with no strengths).
test("parse coverage of data/jan-aushadhi.json", () => {
  const { rows } = JSON.parse(
    readFileSync(
      new URL("../../../../data/jan-aushadhi.json", import.meta.url),
      "utf8",
    ),
  ) as { rows: { generic_name: string }[] };
  const unparsed = rows.filter(
    (r) => !parse(r.generic_name).salts.some((s) => s.strength),
  );
  console.log(
    `parsed ${rows.length - unparsed.length}/${rows.length}; unparsed:`,
  );
  console.log(unparsed.map((r) => `  ${r.generic_name}`).join("\n"));
  expect(rows.length - unparsed.length).toBeGreaterThanOrEqual(2058);
});

// The Worker loads compositions.generated.json instead of parsing on a request
// (#43). After changing the parser or the list, refresh it with
// `npx vitest run --root app/lib -u`; CI fails while it is stale.
test("compositions.generated.json is up to date", async () => {
  const { rows } = JSON.parse(
    readFileSync(
      new URL("../../../../data/jan-aushadhi.json", import.meta.url),
      "utf8",
    ),
  ) as { rows: { generic_name: string; unit_size?: string }[] };
  const lines = rows.map((r) =>
    JSON.stringify(parse(r.generic_name, r.unit_size)),
  );
  await expect(`[\n${lines.join(",\n")}\n]\n`).toMatchFileSnapshot(
    "./compositions.generated.json",
  );
});
