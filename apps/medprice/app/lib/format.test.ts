/// <reference types="node" />
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { parse } from "./composition";
import { formLabel, groupBySalts, LIST, strengthsLabel } from "./format";
import { buildIndex, match, type Medicine } from "./match";

const data = JSON.parse(
  readFileSync(
    new URL("../../../../data/jan-aushadhi.json", import.meta.url),
    "utf8",
  ),
) as {
  meta: { source_url: string; checked_rows: number };
  rows: Medicine[];
};

test("the footer's source matches the data file", () => {
  expect(LIST.url).toBe(data.meta.source_url);
  expect(LIST.entries).toBe(data.meta.checked_rows);
  expect(LIST.entries).toBe(data.rows.length);
});

test("strengths read like a strip", () => {
  const nb = (s: string) => s.replace(/ /g, "\u00a0");
  expect(strengthsLabel(parse("Paracetamol Tablets IP 500 mg"))).toBe(
    nb("500 mg"),
  );
  expect(
    strengthsLabel(parse("Aceclofenac 100mg and Paracetamol 325mg Tablets")),
  ).toBe(`100 + ${nb("325 mg")}`);
  expect(
    strengthsLabel(parse("Paracetamol Oral Suspension IP 250mg per 5ml")),
  ).toBe(nb("250 mg/5 ml"));
  expect(strengthsLabel(parse("Paracetamol Drops 100 mg per ml"))).toBe(
    nb("100 mg/ml"),
  );
  expect(strengthsLabel(parse("Diclofenac Gel IP 1.16%w/w"))).toBe("1.16%");
  expect(
    formLabel(parse("Metformin Hydrochloride Sustained Release Tablets IP")),
  ).toBe("Prolonged release tablet");
});

test("results group by salt set, typed salts first", () => {
  const index = buildIndex(data.rows);
  const groups = groupBySalts(match(index, "paracetamol 500 mg", 40).results);
  expect(groups[0]?.salts).toBe("Paracetamol");
  expect(groups[0]?.related).toBe(false);
  expect(groups[0]?.pockets[0]).toMatchObject({ code: "23", exact: true });
  expect(groups.slice(1).every((g) => g.related)).toBe(true);
  // Each salt set appears once.
  expect(new Set(groups.map((g) => g.salts)).size).toBe(groups.length);
});
